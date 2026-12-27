import ActivityKit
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
        CAPPluginMethod(name: "takePoints", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopTrack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "endWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "steps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speakQueue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speakStop", returnType: CAPPluginReturnPromise),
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

    // MARK: Arka planda konum
    private var manager: CLLocationManager?
    private var points: [CLLocation] = []
    private var denied = false
    private var lastError = 0

    @objc func startTrack(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.points = []
            self.denied = false
            self.lastError = 0
            let m = self.manager ?? CLLocationManager()
            self.manager = m
            m.delegate = self
            m.desiredAccuracy = kCLLocationAccuracyBest
            m.distanceFilter = 3
            m.activityType = .fitness
            m.pausesLocationUpdatesAutomatically = false
            m.allowsBackgroundLocationUpdates = true
            m.showsBackgroundLocationIndicator = true
            if m.authorizationStatus == .notDetermined { m.requestWhenInUseAuthorization() }
            m.startUpdatingLocation()
            self.meters = 0
            self.lastPoint = nil
            self.shownAt = .distantPast
            self.track = .init(meters: 0, speed: 0, timerStart: Date(), paused: false, elapsed: 0)
            self.beginTrackActivity(title: call.getString("title") ?? "Kardiyo", symbol: call.getString("symbol") ?? "figure.run", showsSpeed: call.getBool("speed") ?? false)
            call.resolve()
        }
    }

    @objc func takePoints(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let taken = self.points.map { p -> JSObject in
                ["lat": p.coordinate.latitude, "lon": p.coordinate.longitude, "acc": p.horizontalAccuracy, "t": p.timestamp.timeIntervalSince1970 * 1000]
            }
            self.points = []
            call.resolve(["points": taken, "denied": self.denied, "error": self.lastError])
        }
    }

    @objc func stopTrack(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.manager?.stopUpdatingLocation()
            self.manager?.allowsBackgroundLocationUpdates = false
            self.points = []
            self.track = nil
            Task { for a in Activity<TrackAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
            call.resolve()
        }
    }

    // Mesafe burada da hesaplanır: ekran kapalıyken web tarafı uyur, kilit ekranı yine güncel kalır
    private var meters = 0.0
    private var lastPoint: CLLocation?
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

    private func measure(_ p: CLLocation) {
        guard track != nil, track?.paused == false, p.horizontalAccuracy >= 0, p.horizontalAccuracy <= 35 else { return }
        if let last = lastPoint {
            let d = p.distance(from: last), dt = p.timestamp.timeIntervalSince(last.timestamp)
            if d < 3 || (dt > 0 && d / dt > 25) { return }
            meters += d
            // Ani sıçramayı yumuşat
            if dt > 0 { track?.speed = (track?.speed ?? 0) == 0 ? d / dt : (track?.speed ?? 0) * 0.7 + d / dt * 0.3 }
        }
        lastPoint = p
        track?.meters = meters
        if Date().timeIntervalSince(shownAt) >= 5 { showTrack() }
    }

    @objc func pauseTrack(_ call: CAPPluginCall) {
        let paused = call.getBool("paused") ?? false, elapsed = (call.getDouble("elapsed") ?? 0) / 1000
        DispatchQueue.main.async {
            self.track?.paused = paused
            self.track?.elapsed = elapsed
            self.track?.timerStart = Date().addingTimeInterval(-elapsed)
            self.lastPoint = nil
            self.showTrack()
            call.resolve()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        locations.forEach(measure)
        lastError = 0
        points.append(contentsOf: locations.filter { $0.horizontalAccuracy >= 0 })
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        lastError = (error as NSError).code
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        denied = manager.authorizationStatus == .denied || manager.authorizationStatus == .restricted
    }

    // MARK: Adım sayacı (telefonun kendi sayacı son 7 günü tutar)
    private let pedometer = CMPedometer()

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
                let steps: Int? = await withCheckedContinuation { done in
                    self.pedometer.queryPedometerData(from: start, to: min(next, now)) { data, _ in done.resume(returning: data?.numberOfSteps.intValue) }
                }
                // Bugün okunamıyorsa izin yoktur; eski günlerin boş olması olağan
                if steps == nil && back == 0 { return call.resolve(["available": true]) }
                if let steps, steps > 0 { days.append(["day": format.string(from: start), "steps": steps]) }
            }
            call.resolve(["available": true, "days": days])
        }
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

    // MARK: Canlı antrenman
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
        let title = call.getString("title") ?? "Antrenman", started = date("startedAt") ?? Date()
        // Dinlenme bitince içerik "eskimiş" sayılır; ekran o anda set görünümüne geçer
        let content = ActivityContent(state: state, staleDate: until)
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
