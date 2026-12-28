import ActivityKit
import AppIntents
import Foundation
import UserNotifications

/// Antrenman: kilit ekranı ve Dinamik Ada
struct WorkoutAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var exercise: String
        var setNo: Int
        var setCount: Int
        var load: String
        var done: Int
        var total: Int
        var restSec: Int
        var restStart: Date?
        var restUntil: Date?
        // Kilit ekranından set tamamlanırken sıradaki hareketi göstermek için
        var next: String
        var nextSets: Int
        var nextLoad: String
    }

    var title: String
    var startedAt: Date
}

/// Koşu, yürüyüş, bisiklet ve kamp keşfi
struct TrackAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var meters: Double
        /// Son bölümün hızı (m/sn)
        var speed: Double
        /// Duraklama süreleri düşülmüş başlangıç; duraklatılınca elapsed gösterilir
        var timerStart: Date
        var paused: Bool
        var elapsed: Double
        /// Hareket hâlindeki ortalama hız (m/sn)
        var average = 0.0
        var climb = 0.0
        var pulse = -1
        /// Hedefin 0–1 ilerlemesi; hedef yoksa -1
        var goal = -1.0
        /// Hayaletle fark (sn); artı önde
        var lead: Int?
        /// Rota: 0–99 karesinde x, y, x, y…
        var path: [Int] = []
    }

    var title: String
    var symbol: String
    var showsSpeed: Bool
}

enum TrackSignal { static let toggle = Notification.Name("olympus.track.toggle") }

@available(iOS 17.0, *)
struct ToggleTrackIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Kardiyoyu duraklat ya da sürdür"
    static var isDiscoverable = false
    func perform() async throws -> some IntentResult {
        await MainActor.run { NotificationCenter.default.post(name: TrackSignal.toggle, object: nil) }
        return .result()
    }
}

enum RestNotice {
    static let id = "880001"

    static func set(_ until: Date?, _ text: String) async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])
        guard let until, until > Date() else { return }
        let content = UNMutableNotificationContent()
        content.title = "Dinlenme bitti ⚡"
        content.body = text
        let sound = UserDefaults.standard.string(forKey: "restSound") ?? "olympus.wav"
        if !sound.isEmpty { content.sound = UNNotificationSound(named: UNNotificationSoundName(sound)) }
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, until.timeIntervalSinceNow), repeats: false)
        try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }
}

/// Kilit ekranındaki düğmeler. LiveActivityIntent uygulama sürecinde çalışır; web tarafı uygulama açılınca Inbox'tan alıp işler.
@available(iOS 17.0, *)
private func changeWorkout(_ name: String, _ change: (inout WorkoutAttributes.ContentState) -> Void) async {
    guard let activity = Activity<WorkoutAttributes>.activities.first else { return }
    var state = activity.content.state
    change(&state)
    Inbox.update { all in
        var list = all["live"] as? [[String: Any]] ?? []
        list.append(["type": name, "t": Date().timeIntervalSince1970 * 1000])
        all["live"] = list
    }
    await activity.update(ActivityContent(state: state, staleDate: state.restUntil))
    await RestNotice.set(state.restUntil, "\(state.exercise) · Set \(state.setNo)/\(state.setCount)")
}

@available(iOS 17.0, *)
struct SkipRestIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Dinlenmeyi atla"
    static var isDiscoverable = false
    func perform() async throws -> some IntentResult {
        await changeWorkout("skip") { $0.restUntil = nil; $0.restStart = nil }
        return .result()
    }
}

@available(iOS 17.0, *)
struct ExtendRestIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "15 saniye ekle"
    static var isDiscoverable = false
    func perform() async throws -> some IntentResult {
        await changeWorkout("add") { $0.restUntil = max(Date(), $0.restUntil ?? Date()).addingTimeInterval(15) }
        return .result()
    }
}

@available(iOS 17.0, *)
struct CompleteSetIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Seti tamamla"
    static var isDiscoverable = false
    func perform() async throws -> some IntentResult {
        await changeWorkout("set") { s in
            s.done = min(s.total, s.done + 1)
            if s.setNo < s.setCount {
                s.setNo += 1
            } else {
                s.exercise = s.next
                s.setNo = 1
                s.setCount = s.nextSets
                s.load = s.nextLoad
                s.next = ""
            }
            s.restStart = s.done < s.total ? Date() : nil
            s.restUntil = s.restStart?.addingTimeInterval(Double(s.restSec))
        }
        return .result()
    }
}
