import ActivityKit
import AVFoundation
import CoreBluetooth
import CoreLocation
import CoreMotion
import UIKit

/// Koşu, yürüyüş, bisiklet ve kamp keşfini kaydeder. Her satır anında diske yazılır: uygulama kapansa da kayıt kaybolmaz,
/// açılışta restore() kaldığı yerden sürdürür. Satır biçimi TrackMeter.swift'te. Bütün üyeler ana iş parçacığında kullanılır.
final class TrackRecorder: NSObject, CLLocationManagerDelegate, CBCentralManagerDelegate, CBPeripheralDelegate, AVSpeechSynthesizerDelegate {
    static let shared = TrackRecorder()

    struct Meta: Codable {
        var id: String
        var kind: String
        var title: String
        var symbol: String
        var showsSpeed: Bool
        var voice: Bool
        var maxSpeed: Double
        var start: Double
        /// [tür, değer/çalışma, dinlenme, tekrar]  tür: 0 serbest, 1 mesafe, 2 süre, 3 aralık
        var goal: [Double]
        var ghost: [Double]
    }

    private(set) var meta: Meta?
    private(set) var rows: [[Double]] = []
    private(set) var restored = false
    private var meter = TrackMeter(start: 0, maxSpeed: 12)
    private var coach = TrackCoach(goal: .free, ghost: [])
    private var file: FileHandle?
    private var clock: Timer?

    // Algılayıcılar
    private let location = CLLocationManager()
    private let pedometer = CMPedometer()
    private let altimeter = CMAltimeter()
    private(set) var fix: CLLocation?
    private(set) var error = 0
    private var baroZero = 0.0
    private var baro = -9999.0
    private var stepsBefore = 0.0, walkedBefore = 0.0, stepsNow = 0.0, walkedNow = 0.0
    private var cadence = -1.0
    private var armed = false

    private var url: URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("kardiyo.jsonl")
    }

    override private init() {
        super.init()
        location.delegate = self
        speaker.delegate = self
        // Kilit ekranındaki Duraklat / Devam düğmesi
        NotificationCenter.default.addObserver(forName: TrackSignal.toggle, object: nil, queue: .main) { [weak self] _ in
            guard let self, self.meta != nil else { return }
            self.setPaused(!self.meter.paused)
        }
    }

    var active: Bool { meta != nil }
    var paused: Bool { meter.paused }
    var denied: Bool { [.denied, .restricted].contains(location.authorizationStatus) }
    var coarse: Bool { location.accuracyAuthorization == .reducedAccuracy }
    var meters: Double { meter.meters }
    var activities: Int { Activity<TrackAttributes>.activities.count }

    // MARK: Kayıt
    func begin(_ m: Meta) {
        // Eski sayacı openActivity kapatır: ayrı bir işte kapatılırsa sıra karışıp yenisi de kapanabilir
        halt(keepFile: false, closeActivity: false)
        meta = m
        rows = []
        restored = false
        meter = TrackMeter(start: m.start, maxSpeed: m.maxSpeed)
        coach = Self.coach(m)
        (stepsBefore, walkedBefore, stepsNow, walkedNow, cadence) = (0, 0, 0, 0, -1)
        shape = []
        FileManager.default.createFile(atPath: url.path, contents: nil)
        file = try? FileHandle(forWritingTo: url)
        if let data = try? JSONEncoder().encode(m) { write(data) }
        sense()
        openActivity()
    }

    func setPaused(_ on: Bool) {
        guard meta != nil, meter.paused != on else { return }
        append([max(now, meter.lastTime), on ? 1 : 2])
        if !on { restored = false }
        UINotificationFeedbackGenerator().notificationOccurred(on ? .warning : .success)
        show(force: true)
    }

    /// Kaydı durdurur. Dosya, web tarafı kaydı sakladığını clear() ile bildirene kadar kalır.
    func stop() {
        guard meta != nil else { return }
        halt(keepFile: true)
    }

    func clear() {
        halt(keepFile: false)
    }

    private func halt(keepFile: Bool, closeActivity: Bool = true) {
        clock?.invalidate()
        clock = nil
        location.stopUpdatingLocation()
        location.allowsBackgroundLocationUpdates = false
        pedometer.stopUpdates()
        altimeter.stopRelativeAltitudeUpdates()
        armed = false
        try? file?.close()
        file = nil
        if !keepFile {
            meta = nil
            rows = []
            try? FileManager.default.removeItem(at: url)
        }
        guard closeActivity else { return }
        Task { for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
    }

    /// Uygulama kapanmışsa yarım kalan kaydı diskten kurar
    func restore() {
        guard meta == nil, let text = try? String(contentsOf: url, encoding: .utf8) else {
            if meta == nil { Task { for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } } }
            return
        }
        var lines = text.split(separator: "\n")
        guard !lines.isEmpty, let m = try? JSONDecoder().decode(Meta.self, from: Data(lines.removeFirst().utf8)) else { return clear() }
        meta = m
        meter = TrackMeter(start: m.start, maxSpeed: m.maxSpeed)
        coach = Self.coach(m)
        rows = lines.compactMap { try? JSONDecoder().decode([Double].self, from: Data($0.utf8)) }
        for r in rows { feed(r, speak: false) }
        if let s = rows.last(where: { $0[1] == 3 }) { stepsBefore = s[2]; walkedBefore = s[3] }
        file = try? FileHandle(forWritingTo: url)
        _ = try? file?.seekToEnd()
        write(Data()) // yarım kalmış son satır varsa kapat
        restored = true
        // Uzun ara: arada geçen süre sayılmasın diye son noktada duraklatılmış açılır
        if !meter.paused, now - meter.lastTime > 120 { append([meter.lastTime + 1, 1]) }
        sense()
        if Activity<TrackAttributes>.activities.isEmpty { openActivity() } else { show(force: true) }
    }

    private static func coach(_ m: Meta) -> TrackCoach {
        let g = m.goal.count == 4 ? m.goal : [0, 0, 0, 0]
        let goal: TrackCoach.Goal = g[0] == 1 && g[1] > 0 ? .distance(g[1]) : g[0] == 2 && g[1] > 0 ? .time(g[1]) : g[0] == 3 && g[1] + g[2] > 0 && g[3] >= 1 ? .interval(work: g[1], rest: g[2], reps: Int(g[3])) : .free
        return TrackCoach(goal: goal, ghost: m.ghost)
    }

    private var now: Double { Date().timeIntervalSince1970 }

    private func write(_ data: Data) {
        try? file?.write(contentsOf: data + Data("\n".utf8))
    }

    private func append(_ row: [Double]) {
        // JSON sonsuz sayı taşıyamaz
        let r = row.map { $0.isFinite ? $0 : -1 }
        rows.append(r)
        if let data = try? JSONEncoder().encode(r) { write(data) }
        feed(r, speak: true)
        show(force: false)
    }

    private func feed(_ r: [Double], speak: Bool) {
        meter.add(r)
        let words = coach.cues(meters: meter.meters, clock: meter.clock(r[0]), splits: meter.splits)
        if speak, meta?.voice == true, !words.isEmpty { say(words.joined(separator: ". ")) }
        if r[1] == 0, meter.hasFix, !meter.paused { trace(meter.lat, meter.lon) }
    }

    // MARK: Algılayıcılar
    /// Başlamadan önce sinyali ısıtır; kayıt ekranı kapanınca durur
    func arm(_ on: Bool) {
        armed = on
        guard meta == nil else { return }
        if on { startLocation(background: false) } else { location.stopUpdatingLocation(); fix = nil }
    }

    private func startLocation(background: Bool) {
        location.desiredAccuracy = kCLLocationAccuracyBest
        location.distanceFilter = kCLDistanceFilterNone
        location.activityType = .fitness
        location.pausesLocationUpdatesAutomatically = false
        location.allowsBackgroundLocationUpdates = background
        location.showsBackgroundLocationIndicator = background
        if location.authorizationStatus == .notDetermined { location.requestWhenInUseAuthorization() }
        location.startUpdatingLocation()
    }

    private func sense() {
        guard let m = meta else { return }
        startLocation(background: true)
        baro = -9999
        if CMAltimeter.isRelativeAltitudeAvailable() {
            // Yeniden başlayan barometre sıfırdan sayar; önceki değerin üstüne eklenir
            baroZero = rows.last(where: { $0[1] == 0 && $0.count > 9 && $0[9] > -9000 })?[9] ?? 0
            altimeter.startRelativeAltitudeUpdates(to: .main) { [weak self] data, _ in
                guard let self, let data else { return }
                self.baro = self.baroZero + data.relativeAltitude.doubleValue
            }
        }
        if m.kind != "ride", CMPedometer.isStepCountingAvailable() {
            pedometer.startUpdates(from: Date()) { [weak self] data, _ in
                guard let data else { return }
                DispatchQueue.main.async {
                    guard let self, self.meta != nil else { return }
                    self.stepsNow = data.numberOfSteps.doubleValue
                    self.walkedNow = data.distance?.doubleValue ?? self.stepsNow * 0.72
                    self.cadence = data.currentCadence.map { $0.doubleValue * 60 } ?? -1
                    self.append([self.now, 3, self.stepsBefore + self.stepsNow, self.walkedBefore + self.walkedNow, self.pulse, self.cadence])
                }
            }
        }
        clock?.invalidate()
        // Süre hedefi ve aralıklar konum gelmese de ilerlesin
        let t = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.beat() }
        RunLoop.main.add(t, forMode: .common)
        clock = t
    }

    private func beat() {
        guard let m = meta, !meter.paused else { return }
        let words = coach.cues(meters: meter.meters, clock: meter.clock(now), splits: meter.splits)
        if m.voice, !words.isEmpty { say(words.joined(separator: ". ")) }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        error = 0
        for p in locations where p.horizontalAccuracy >= 0 {
            fix = p
            guard meta != nil else { continue }
            let t = p.timestamp.timeIntervalSince1970
            guard t >= meter.start - 2 else { continue } // önbellekteki eski nokta
            append([t, 0, p.coordinate.latitude, p.coordinate.longitude, p.horizontalAccuracy, p.altitude, p.verticalAccuracy, p.speed, p.speedAccuracy, baro, pulse, cadence])
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { self.error = (error as NSError).code }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        if meta != nil || armed, [.authorizedWhenInUse, .authorizedAlways].contains(manager.authorizationStatus) { manager.startUpdatingLocation() }
    }

    // MARK: Nabız (standart Bluetooth nabız yayını: göğüs bandı ya da yayın açık bir saat)
    private var central: CBCentralManager?
    private var strap: CBPeripheral?
    private var pulseAt = Date.distantPast
    private var lastPulse = -1.0
    private(set) var pulseName = ""
    /// Son 6 saniyede gelen değer; yoksa -1
    var pulse: Double { Date().timeIntervalSince(pulseAt) < 6 ? lastPulse : -1 }
    var pulseState: String {
        guard let central else { return "off" }
        switch central.state {
        case .poweredOff: return "bluetooth"
        case .unauthorized: return "denied"
        default: return pulse > 0 ? "on" : strap != nil ? "connecting" : "searching"
        }
    }

    func findPulse(_ on: Bool) {
        guard on else {
            if let strap { central?.cancelPeripheralConnection(strap) }
            central?.stopScan()
            strap = nil
            central = nil
            pulseName = ""
            pulseAt = .distantPast
            return
        }
        if central == nil { central = CBCentralManager(delegate: self, queue: .main) } else { scan() }
    }

    private let service = CBUUID(string: "180D"), measurement = CBUUID(string: "2A37")
    private func scan() {
        guard let central, central.state == .poweredOn, strap == nil else { return }
        if let known = central.retrieveConnectedPeripherals(withServices: [service]).first { return join(known) }
        central.scanForPeripherals(withServices: [service])
    }
    private func join(_ p: CBPeripheral) {
        strap = p
        pulseName = p.name ?? "Nabız ölçer"
        p.delegate = self
        central?.stopScan()
        central?.connect(p)
    }
    func centralManagerDidUpdateState(_ central: CBCentralManager) { scan() }
    func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) { if strap == nil { join(peripheral) } }
    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) { peripheral.discoverServices([service]) }
    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) { strap = nil; scan() }
    // Kopunca bekleyen bağlantı isteği, saat yeniden görünür olunca kendiliğinden tamamlanır
    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) { if strap === peripheral { central.connect(peripheral) } }
    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) { peripheral.services?.forEach { peripheral.discoverCharacteristics([measurement], for: $0) } }
    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        service.characteristics?.filter { $0.uuid == measurement }.forEach { peripheral.setNotifyValue(true, for: $0) }
    }
    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        guard let d = characteristic.value.map({ [UInt8]($0) }), d.count >= 2 else { return }
        // İlk bitte değerin 1 mi 2 bayt mı olduğu yazar
        let v = d[0] & 1 == 0 ? Int(d[1]) : d.count >= 3 ? Int(d[1]) | Int(d[2]) << 8 : 0
        guard (30...240).contains(v) else { return }
        lastPulse = Double(v)
        pulseAt = Date()
    }

    // MARK: Ses
    private let speaker = AVSpeechSynthesizer()
    func setVoice(_ on: Bool) {
        meta?.voice = on
        if !on { speaker.stopSpeaking(at: .immediate) }
    }
    private func say(_ text: String) {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .voicePrompt, options: [.duckOthers, .interruptSpokenAudioAndMixWithOthers])
        try? s.setActive(true)
        let u = AVSpeechUtterance(string: text)
        u.voice = AVSpeechSynthesisVoice(language: "tr-TR")
        speaker.speak(u)
    }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        // Kısılan müzik eski sesine dönsün
        if !synthesizer.isSpeaking { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
    }

    // MARK: Kilit ekranı ve Dinamik Ada
    private var shownAt = Date.distantPast
    private var shape: [(Double, Double)] = []

    /// Kilit ekranındaki küçük rota: nokta sayısı artınca seyreltilir
    private func trace(_ lat: Double, _ lon: Double) {
        if let l = shape.last, abs(l.0 - lat) < 0.00008, abs(l.1 - lon) < 0.0001 { return }
        shape.append((lat, lon))
        if shape.count > 240 { shape = shape.enumerated().filter { $0.offset % 2 == 0 }.map(\.element) }
    }

    private var state: TrackAttributes.ContentState {
        let t = now, c = meter.clock(t)
        // 0–99 karesine sığdırılmış en çok 40 nokta
        var path: [Int] = []
        if shape.count > 1 {
            let step = max(1, Int((Double(shape.count) / 39).rounded(.up)))
            var pts = shape.enumerated().filter { $0.offset % step == 0 }.map(\.element)
            pts.append(shape[shape.count - 1])
            let k = cos(pts[0].0 * .pi / 180), xs = pts.map { $0.1 * k }, ys = pts.map { $0.0 }
            let x0 = xs.min() ?? 0, y0 = ys.min() ?? 0, w = (xs.max() ?? 0) - x0, h = (ys.max() ?? 0) - y0, size = max(w, h, 0.0002)
            for i in pts.indices {
                path.append(Int(((xs[i] - x0 + (size - w) / 2) / size * 99).rounded()))
                path.append(Int((99 - (ys[i] - y0 + (size - h) / 2) / size * 99).rounded()))
            }
        }
        return .init(meters: meter.meters, speed: meter.speed, timerStart: Date(timeIntervalSince1970: t - c), paused: meter.paused, elapsed: c,
                     average: meter.moving > 5 ? meter.meters / meter.moving : 0, climb: meter.climb, pulse: Int(pulse), goal: coach.progress(meter.meters, c), lead: coach.lead(meter.meters, c).map { Int($0.rounded()) }, path: path)
    }

    private func openActivity() {
        guard let m = meta, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let first = state
        shownAt = Date()
        Task {
            for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            _ = try? Activity.request(attributes: TrackAttributes(title: m.title, symbol: m.symbol, showsSpeed: m.showsSpeed), content: ActivityContent(state: first, staleDate: nil))
        }
    }

    private func show(force: Bool) {
        guard meta != nil, force || Date().timeIntervalSince(shownAt) >= 5 else { return }
        shownAt = Date()
        let s = state
        Task { for a in Activity<TrackAttributes>.activities { await a.update(ActivityContent(state: s, staleDate: nil)) } }
    }

    #if DEBUG
    /// Bulut denemesi: yapay noktaları gerçek konumların geçtiği yoldan geçirir
    func inject(_ list: [CLLocation]) { locationManager(location, didUpdateLocations: list) }
    #endif
}
