import ActivityKit
import AudioToolbox
import AVFoundation
import Capacitor
import CoreLocation
import CoreMotion
import LocalAuthentication
import UIKit

/// Uygulamanın kendi eklentisini kaydeden köprü denetleyicisi (SceneDelegate bunu açar)
class OlympusBridgeController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(OlympusNative())
    }
}

/// JavaScript karşılığı: js/58-ios-ozellikler.js
@objc(OlympusNative)
class OlympusNative: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate, AVSpeechSynthesizerDelegate {
    let identifier = "OlympusNative"
    let jsName = "OlympusNative"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnNone),
        CAPPluginMethod(name: "takeInbox", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startTrack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pauseTrack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackClear", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackVoice", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackArm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackFeed", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopTrack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "endWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "steps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sprintArm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sprintStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sprintState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sprintStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speakQueue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speakStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "probe", returnType: CAPPluginReturnPromise)
    ]

    /// Yalnız bulut denemesinde: farklı konum ayarlarının kaç nokta aldığını karşılaştırır
    @objc func probe(_ call: CAPPluginCall) {
        #if DEBUG
        DispatchQueue.main.async {
            if self.probes.isEmpty {
                self.probes = [
                    LocationProbe("yalin") { _ in },
                    LocationProbe("mesafe3") { $0.distanceFilter = 3; $0.desiredAccuracy = kCLLocationAccuracyBest },
                    LocationProbe("fitness") { $0.activityType = .fitness },
                    LocationProbe("arkaplan") { $0.allowsBackgroundLocationUpdates = true; $0.pausesLocationUpdatesAutomatically = false }
                ]
            }
            var out: JSObject = ["izin": Int(self.probes[0].manager.authorizationStatus.rawValue), "tam": self.probes[0].manager.accuracyAuthorization == .fullAccuracy]
            for p in self.probes { out[p.name] = "\(p.count) nokta, hata \(p.error), son \(p.last)" }
            call.resolve(out)
        }
        #else
        call.resolve([:])
        #endif
    }
    #if DEBUG
    private var probes: [LocationProbe] = []
    #endif

    // MARK: Titreşim
    @objc func haptic(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "light"
        DispatchQueue.main.async {
            switch kind {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        }
    }

    // MARK: Kestirmeler, Siri, widget
    @objc func takeInbox(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            // Arka planda alınırsa JavaScript işleyemeden askıya alınabilir; kayıt kaybolmasın
            guard UIApplication.shared.applicationState != .background else { return call.resolve([:]) }
            guard let data = try? JSONSerialization.data(withJSONObject: Inbox.take()),
                  let object = try? JSONSerialization.jsonObject(with: data) as? JSObject else { return call.resolve([:]) }
            call.resolve(object)
        }
    }

    // MARK: Face ID
    @objc func unlock(_ call: CAPPluginCall) {
        let context = LAContext()
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else {
            return call.resolve(["ok": false, "available": false])
        }
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Olympus'un kilidini aç") { ok, _ in
            call.resolve(["ok": ok, "available": true])
        }
    }

    // MARK: Kardiyo kaydı (motor: TrackRecorder.swift)
    private let recorder = TrackRecorder.shared

    @objc func startTrack(_ call: CAPPluginCall) {
        let goal = call.getArray("goal") ?? [], ghost = call.getArray("ghost") ?? []
        func numbers(_ l: JSArray) -> [Double] { l.compactMap { ($0 as? NSNumber)?.doubleValue } }
        let meta = TrackRecorder.Meta(
            id: call.getString("id") ?? "", kind: call.getString("kind") ?? "run", title: call.getString("title") ?? "Kardiyo", symbol: call.getString("symbol") ?? "figure.run",
            showsSpeed: call.getBool("speed") ?? false, voice: call.getBool("voice") ?? false, maxSpeed: call.getDouble("max") ?? 12,
            start: (call.getDouble("start") ?? Date().timeIntervalSince1970 * 1000) / 1000, goal: numbers(goal), ghost: numbers(ghost))
        DispatchQueue.main.async {
            self.recorder.begin(meta)
            call.resolve()
        }
    }

    /// Kaydın durumu ve "from" sırasından sonraki satırlar
    @objc func trackState(_ call: CAPPluginCall) {
        let from = max(0, call.getInt("from") ?? 0)
        DispatchQueue.main.async {
            let r = self.recorder
            var out: JSObject = ["active": r.active, "paused": r.paused, "restored": r.restored, "denied": r.denied, "coarse": r.coarse, "error": r.error, "count": r.rows.count, "meters": r.meters, "activities": r.activities,
                                 "pulse": r.pulse, "pulseState": r.pulseState, "pulseName": r.pulseName]
            if let m = r.meta { out["id"] = m.id; out["kind"] = m.kind; out["title"] = m.title; out["start"] = m.start * 1000; out["voice"] = m.voice; out["goal"] = m.goal; out["ghost"] = m.ghost }
            if let p = r.fix { out["fix"] = [p.coordinate.latitude, p.coordinate.longitude, p.horizontalAccuracy, p.timestamp.timeIntervalSince1970 * 1000] as [Double] }
            out["rows"] = r.rows.count > from ? r.rows[from...].map { $0 as JSArray } as JSArray : []
            call.resolve(out)
        }
    }

    @objc func pauseTrack(_ call: CAPPluginCall) {
        let paused = call.getBool("paused") ?? false
        DispatchQueue.main.async { self.recorder.setPaused(paused); call.resolve() }
    }

    @objc func stopTrack(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.recorder.stop(); call.resolve() }
    }

    /// Web tarafı kaydı sakladı: dosya silinebilir
    @objc func trackClear(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.recorder.clear(); call.resolve() }
    }

    @objc func trackVoice(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async { self.recorder.setVoice(on); call.resolve() }
    }

    /// Başlangıç ekranı: GPS'i ısıtır, istenirse nabız ölçer arar
    @objc func trackArm(_ call: CAPPluginCall) {
        let on = call.getBool("on"), pulse = call.getBool("pulse")
        DispatchQueue.main.async {
            if let on { self.recorder.arm(on) }
            if let pulse { self.recorder.findPulse(pulse) }
            call.resolve()
        }
    }

    /// Yalnız bulut denemesinde: yapay konumlar [t, enlem, boylam, doğruluk, hız]
    @objc func trackFeed(_ call: CAPPluginCall) {
        #if DEBUG
        let list = (call.getArray("points") ?? []).compactMap { ($0 as? JSArray)?.compactMap { ($0 as? NSNumber)?.doubleValue } }.filter { $0.count == 5 }.map { p in
            CLLocation(coordinate: .init(latitude: p[1], longitude: p[2]), altitude: 900, horizontalAccuracy: p[3], verticalAccuracy: 5, course: 0, courseAccuracy: 5, speed: p[4], speedAccuracy: 0.4, timestamp: Date(timeIntervalSince1970: p[0] / 1000))
        }
        DispatchQueue.main.async { self.recorder.inject(list); call.resolve(["n": list.count]) }
        #else
        call.resolve([:])
        #endif
    }

    // MARK: Mesafe koşusunun konumu ve kilit ekranı
    private var manager: CLLocationManager?
    private var denied = false
    private var shownAt = Date.distantPast
    private var track: TrackAttributes.ContentState?

    private func beginTrackActivity(title: String, symbol: String, showsSpeed: Bool) {
        guard let track, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        Task {
            for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            _ = try? Activity.request(attributes: TrackAttributes(title: title, symbol: symbol, showsSpeed: showsSpeed), content: ActivityContent(state: track, staleDate: nil))
        }
    }

    private func showTrack() {
        guard let track else { return }
        shownAt = Date()
        Task { for a in Activity<TrackAttributes>.activities { await a.update(ActivityContent(state: track, staleDate: nil)) } }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        if sprintArmed { locations.forEach(measureSprint) }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {}

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        denied = manager.authorizationStatus == .denied || manager.authorizationStatus == .restricted
    }

    // MARK: Hareket (telefonun kendi sayacı son 7 günü tutar; Sağlık yetkisi istemez)
    private let pedometer = CMPedometer()
    private let motion = CMMotionActivityManager()

    private func pedometerData(_ from: Date, _ to: Date) async -> CMPedometerData? {
        await withCheckedContinuation { done in
            pedometer.queryPedometerData(from: from, to: to) { data, _ in done.resume(returning: data) }
        }
    }

    /// Yürüme, koşma ve bisiklet dakikaları
    private func activeMinutes(_ from: Date, _ to: Date) async -> Int {
        guard CMMotionActivityManager.isActivityAvailable() else { return 0 }
        let list: [CMMotionActivity] = await withCheckedContinuation { done in
            motion.queryActivityStarting(from: from, to: to, to: .main) { items, _ in done.resume(returning: items ?? []) }
        }
        var seconds = 0.0
        for (i, a) in list.enumerated() where (a.walking || a.running || a.cycling) && a.confidence != .low {
            let end = i + 1 < list.count ? list[i + 1].startDate : to
            seconds += min(3 * 3600, max(0, end.timeIntervalSince(a.startDate)))
        }
        return Int(seconds / 60)
    }

    @objc func steps(_ call: CAPPluginCall) {
        guard CMPedometer.isStepCountingAvailable() else { return call.resolve(["available": false]) }
        let count = min(7, max(1, call.getInt("days") ?? 7))
        let calendar = Calendar.current, now = Date(), today = calendar.startOfDay(for: now)
        let format = DateFormatter()
        format.calendar = Calendar(identifier: .gregorian)
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "yyyy-MM-dd"
        Task {
            var days: [JSObject] = []
            for back in 0..<count {
                guard let start = calendar.date(byAdding: .day, value: -back, to: today),
                      let next = calendar.date(byAdding: .day, value: 1, to: start) else { continue }
                let end = min(next, now), data = await self.pedometerData(start, end)
                // Bugün okunamıyorsa izin yoktur; eski günlerin boş olması olağan
                if data == nil && back == 0 { return call.resolve(["available": true]) }
                guard let data, data.numberOfSteps.intValue > 0 else { continue }
                var day: JSObject = ["day": format.string(from: start), "steps": data.numberOfSteps.intValue, "dist": data.distance?.doubleValue ?? 0, "floors": data.floorsAscended?.intValue ?? 0]
                day["min"] = await self.activeMinutes(start, end)
                if back < 2 {
                    var hours = [Int](repeating: 0, count: 24)
                    for h in 0..<24 {
                        guard let a = calendar.date(byAdding: .hour, value: h, to: start), a < end else { break }
                        hours[h] = await self.pedometerData(a, min(a.addingTimeInterval(3600), end))?.numberOfSteps.intValue ?? 0
                    }
                    day["hours"] = hours
                }
                days.append(day)
            }
            call.resolve(["available": true, "days": days])
        }
    }

    // MARK: Mesafe koşusu (hedefte kendisi durur; ekran kapalıyken de)
    private var sprint: SprintMeter?
    private var sprintAcc = -1.0
    private var sprintArmed = false
    private var spokenSplits = 0

    @objc func sprintArm(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let m = self.manager ?? CLLocationManager()
            self.manager = m
            m.delegate = self
            m.desiredAccuracy = kCLLocationAccuracyBestForNavigation
            m.distanceFilter = kCLDistanceFilterNone
            m.activityType = .fitness
            m.pausesLocationUpdatesAutomatically = false
            m.allowsBackgroundLocationUpdates = true
            self.denied = m.authorizationStatus == .denied || m.authorizationStatus == .restricted
            if m.authorizationStatus == .notDetermined { m.requestWhenInUseAuthorization() }
            self.sprint = nil
            self.sprintAcc = -1
            self.sprintArmed = true
            m.startUpdatingLocation()
            call.resolve()
        }
    }

    @objc func sprintStart(_ call: CAPPluginCall) {
        let target = call.getDouble("target") ?? 400, factor = call.getDouble("factor") ?? 1, start = (call.getDouble("start") ?? Date().timeIntervalSince1970 * 1000) / 1000
        DispatchQueue.main.async {
            self.sprint = SprintMeter(target: target, factor: factor, start: start)
            self.spokenSplits = 0
            let at = Date(timeIntervalSince1970: start)
            self.track = .init(meters: 0, speed: 0, timerStart: at, paused: false, elapsed: 0, goal: 0)
            self.shownAt = .distantPast
            self.beginTrackActivity(title: "\(Int(target)) metre", symbol: "figure.run", showsSpeed: false)
            // Geri sayım ve başlangıç sesi ekran kapansa da gelir
            self.announce("Hazır", after: 0)
            DispatchQueue.main.asyncAfter(deadline: .now() + max(0, at.timeIntervalSinceNow)) { if self.sprint != nil { self.announce("Başla", after: 0) } }
            call.resolve()
        }
    }

    @objc func sprintState(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["acc": self.sprintAcc, "denied": self.denied, "meters": self.sprint?.meters ?? 0, "splits": self.sprint?.splits ?? [], "finish": self.sprint?.finish ?? 0])
        }
    }

    @objc func sprintStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.sprintArmed = false
            self.sprint = nil
            self.track = nil
            self.manager?.stopUpdatingLocation()
            self.manager?.allowsBackgroundLocationUpdates = false
            Task { for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
            call.resolve()
        }
    }

    private func spoken(_ seconds: Double) -> String {
        let m = Int(seconds) / 60, s = Int(seconds) % 60, tenth = Int(seconds * 10) % 10
        return (m > 0 ? "\(m) dakika " : "") + "\(s) nokta \(tenth) saniye"
    }

    private func measureSprint(_ p: CLLocation) {
        sprintAcc = p.horizontalAccuracy
        guard var s = sprint, s.finish == nil else { return }
        s.add(.init(t: p.timestamp.timeIntervalSince1970, lat: p.coordinate.latitude, lon: p.coordinate.longitude, acc: p.horizontalAccuracy, speed: p.speed, speedAcc: p.speedAccuracy))
        sprint = s
        track?.meters = s.meters
        track?.goal = min(1, s.meters / s.target)
        track?.speed = max(0, p.speed)
        if let finish = s.finish {
            track?.paused = true
            track?.elapsed = finish
            showTrack()
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
            announce("Bitti. \(Int(s.target)) metre. \(spoken(finish))", after: 0)
        } else {
            // 400 metrede 200'ü, uzun mesafede her 500 metreyi söyler
            let every = s.target <= 800 ? 2 : 5
            if s.splits.count > spokenSplits, s.splits.count % every == 0, let t = s.splits.last { announce("\(s.splits.count * 100) metre. \(spoken(t))", after: 0) }
            if Date().timeIntervalSince(shownAt) >= 4 { showTrack() }
        }
        spokenSplits = s.splits.count
    }

    private var announcer = AVSpeechSynthesizer()
    private func announce(_ text: String, after: Double) {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .voicePrompt, options: [.duckOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        let u = AVSpeechUtterance(string: text)
        u.voice = AVSpeechSynthesisVoice(language: "tr-TR")
        u.preUtteranceDelay = after
        announcer.stopSpeaking(at: .immediate)
        announcer.speak(u)
    }

    // MARK: Sesli çalışma (ekran kapalıyken de sürer: UIBackgroundModes → audio)
    private var synthesizer: AVSpeechSynthesizer?
    private var queue: [AVSpeechUtterance] = []

    @objc func speakQueue(_ call: CAPPluginCall) {
        let items = call.getArray("items", JSObject.self) ?? []
        DispatchQueue.main.async {
            self.silence()
            do {
                try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio, options: [.duckOthers])
                try AVAudioSession.sharedInstance().setActive(true)
            } catch { return call.reject(error.localizedDescription) }
            let s = AVSpeechSynthesizer()
            s.delegate = self
            self.synthesizer = s
            self.queue = items.map { item in
                let u = AVSpeechUtterance(string: item["text"] as? String ?? "")
                u.voice = AVSpeechSynthesisVoice(language: "tr-TR")
                u.postUtteranceDelay = (item["after"] as? NSNumber)?.doubleValue ?? 1
                return u
            }
            self.queue.forEach { s.speak($0) }
            call.resolve()
        }
    }

    @objc func speakStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.silence()
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            call.resolve()
        }
    }

    private func silence() {
        synthesizer?.delegate = nil
        synthesizer?.stopSpeaking(at: .immediate)
        synthesizer = nil
        queue = []
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didStart utterance: AVSpeechUtterance) {
        guard let i = queue.firstIndex(where: { $0 === utterance }) else { return }
        notifyListeners("spoken", data: ["index": i])
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        if utterance === queue.last { notifyListeners("spokenEnd", data: [:]) }
    }

    // MARK: Paylaş (rapor PDF'i: Dosyalar, WhatsApp, Yazdır…)
    @objc func shareFile(_ call: CAPPluginCall) {
        guard let data = Data(base64Encoded: call.getString("data") ?? ""), !data.isEmpty else { return call.reject("Dosya boş") }
        let name = (call.getString("name") ?? "rapor.pdf").replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        do { try data.write(to: url, options: .atomic) } catch { return call.reject("Dosya yazılamadı") }
        DispatchQueue.main.async {
            guard let root = self.bridge?.viewController else { return call.reject("Ekran yok") }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = root.view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: root.view.bounds.midX, y: root.view.bounds.maxY - 60, width: 1, height: 1)
            sheet.completionWithItemsHandler = { _, done, _, _ in call.resolve(["done": done]) }
            root.present(sheet, animated: true)
        }
    }

    // MARK: Canlı antrenman
    private var restRefresh: Task<Void, Never>?

    @objc func showWorkout(_ call: CAPPluginCall) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return call.resolve(["shown": false]) }
        func date(_ key: String) -> Date? { call.getDouble(key).map { Date(timeIntervalSince1970: $0 / 1000) } }
        let until = date("restUntil")
        let state = WorkoutAttributes.ContentState(
            exercise: call.getString("exercise") ?? "", setNo: call.getInt("setNo") ?? 1, setCount: max(1, call.getInt("setCount") ?? 1),
            load: call.getString("load") ?? "", done: call.getInt("done") ?? 0, total: max(1, call.getInt("total") ?? 1),
            restSec: call.getInt("restSec") ?? 90, restStart: until == nil ? nil : (date("restStart") ?? Date()), restUntil: until,
            next: call.getString("next") ?? "", nextSets: max(1, call.getInt("nextSets") ?? 1), nextLoad: call.getString("nextLoad") ?? ""
        )
        // Kilit ekranından tamamlanan setin dinlenme bildirimi de seçilen sesle gelsin ("" = sessiz)
        if let sound = call.getString("sound") { UserDefaults.standard.set(sound, forKey: "restSound") }
        let title = call.getString("title") ?? "Antrenman", started = date("startedAt") ?? Date()
        // Dinlenme bitince içerik "eskimiş" sayılır; ekran o anda set görünümüne geçer
        let content = ActivityContent(state: state, staleDate: until)
        restRefresh?.cancel()
        if let until, until > Date() {
            restRefresh = Task {
                try? await Task.sleep(for: .seconds(until.timeIntervalSinceNow + 0.5))
                guard !Task.isCancelled else { return }
                for activity in Activity<WorkoutAttributes>.activities where activity.content.state.restUntil == until {
                    var ended = activity.content.state
                    ended.restStart = nil
                    ended.restUntil = nil
                    await activity.update(ActivityContent(state: ended, staleDate: nil))
                }
            }
        }
        Task {
            if let current = Activity<WorkoutAttributes>.activities.first(where: { $0.activityState == .active || $0.activityState == .stale }) {
                await current.update(content)
                return call.resolve(["shown": true])
            }
            do {
                _ = try Activity.request(attributes: WorkoutAttributes(title: title, startedAt: started), content: content)
                call.resolve(["shown": true])
            } catch {
                call.resolve(["shown": false, "error": error.localizedDescription])
            }
        }
    }

    @objc func endWorkout(_ call: CAPPluginCall) {
        restRefresh?.cancel()
        Task {
            for activity in Activity<WorkoutAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }
}

#if DEBUG
private class LocationProbe: NSObject, CLLocationManagerDelegate {
    let name: String
    let manager = CLLocationManager()
    var count = 0
    var error = 0
    var last = "-"

    init(_ name: String, _ setup: (CLLocationManager) -> Void) {
        self.name = name
        super.init()
        manager.delegate = self
        setup(manager)
        manager.startUpdatingLocation()
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        count += locations.count
        if let l = locations.last { last = "\(l.coordinate.latitude) dogruluk \(l.horizontalAccuracy)" }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { self.error = (error as NSError).code }
}
#endif
