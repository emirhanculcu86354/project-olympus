import ActivityKit
import AppIntents
import Foundation

/// Kestirmeler, Siri ve widget'tan gelen kayıtların uygulama açılana kadar beklediği yer.
/// Yalnızca uygulama sürecinde yazılır; JavaScript tarafı OlympusNative.takeInbox ile alır.
enum Inbox {
    private static let key = "olympus.inbox"

    static func take() -> [String: Any] {
        let all = UserDefaults.standard.dictionary(forKey: key) ?? [:]
        UserDefaults.standard.removeObject(forKey: key)
        return all
    }

    static func update(_ change: (inout [String: Any]) -> Void) {
        var all = UserDefaults.standard.dictionary(forKey: key) ?? [:]
        change(&all)
        UserDefaults.standard.set(all, forKey: key)
    }

    static func today() -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }
}

/// Kilit ekranı ve Dinamik Ada'daki antrenman
@available(iOS 16.2, *)
struct WorkoutAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var exercise: String
        var detail: String
        var done: Int
        var total: Int
        var restUntil: Date?
    }

    var title: String
    var startedAt: Date
}

/// LiveActivityIntent olduğu için widget'taki düğmeden de uygulama sürecinde çalışır
@available(iOS 17.0, *)
struct AddWaterIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Su ekle"
    static var description = IntentDescription("Olympus'a 250 ml su kaydeder.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        Inbox.update { all in
            let day = Inbox.today()
            var water = all["water"] as? [String: Int] ?? [:]
            water[day] = (water[day] ?? 0) + 250
            all["water"] = water
        }
        return .result(dialog: "250 ml su kaydedildi")
    }
}
