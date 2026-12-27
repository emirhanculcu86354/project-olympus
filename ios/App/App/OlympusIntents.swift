import AppIntents

/// Kestirmeler uygulaması Sağlık verisini okuyup bu eyleme verir; böylece Olympus'un HealthKit yetkisi gerekmez.
@available(iOS 17.0, *)
struct SendHealthIntent: AppIntent {
    static var title: LocalizedStringResource = "Sağlık verisi gönder"
    static var description = IntentDescription("Bugünün adım, nabız, uyku, kalori ve kilo değerlerini Olympus'a kaydeder. Bilmediğin alanı boş bırak.")

    @Parameter(title: "Adım") var steps: [Double]?
    @Parameter(title: "Dinlenik nabız") var heartRate: [Double]?
    @Parameter(title: "Uyku") var sleep: [Double]?
    @Parameter(title: "Aktif kalori") var calories: [Double]?
    @Parameter(title: "Kilo") var weight: [Double]?
    @Parameter(title: "Mesafe (km)") var distance: [Double]?
    @Parameter(title: "Egzersiz dakikası") var exercise: [Double]?
    @Parameter(title: "Çıkılan kat") var floors: [Double]?

    static var parameterSummary: some ParameterSummary {
        Summary("Olympus'a sağlık verisi gönder") {
            \.$steps
            \.$heartRate
            \.$sleep
            \.$calories
            \.$weight
            \.$distance
            \.$exercise
            \.$floors
        }
    }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        // Kestirmeler tek değer de, "Sağlık Örnekleri" listesinin tamamını da verebilir
        let values: [String: Double?] = [
            "steps": steps?.reduce(0, +), "rhr": heartRate?.last, "sleep": sleep?.reduce(0, +),
            "kcal": calories?.reduce(0, +), "weight": weight?.last,
            "dist": distance?.reduce(0, +), "min": exercise?.reduce(0, +), "floors": floors?.reduce(0, +)
        ]
        let filled = values.compactMapValues { $0 }.filter { $0.value > 0 }
        guard !filled.isEmpty else { return .result(dialog: "Gönderilecek değer yok") }
        Inbox.update { all in
            let day = Inbox.today()
            var health = all["health"] as? [String: [String: Double]] ?? [:]
            health[day] = (health[day] ?? [:]).merging(filled) { $1 }
            all["health"] = health
        }
        return .result(dialog: "Olympus'a \(filled.count) değer gönderildi")
    }
}

@available(iOS 17.0, *)
struct StartWorkoutIntent: AppIntent {
    static var title: LocalizedStringResource = "Antrenmanı başlat"
    static var description = IntentDescription("Olympus'u açıp bugünün antrenmanını başlatır.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Inbox.update { $0["start"] = true }
        return .result()
    }
}

@available(iOS 17.0, *)
struct SprintIntent: AppIntent {
    static var title: LocalizedStringResource = "Mesafe koşusu"
    static var description = IntentDescription("400 metre gibi bir mesafede süreyi kendisi durduran ölçümü açar.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Inbox.update { $0["action"] = "sprint" }
        return .result()
    }
}

@available(iOS 17.0, *)
struct OlympusShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: AddWaterIntent(), phrases: ["\(.applicationName) su ekle"], shortTitle: "Su ekle", systemImageName: "drop.fill")
        AppShortcut(intent: StartWorkoutIntent(), phrases: ["\(.applicationName) antrenmanı başlat"], shortTitle: "Antrenmanı başlat", systemImageName: "dumbbell.fill")
        AppShortcut(intent: SendHealthIntent(), phrases: ["\(.applicationName) sağlık verisi gönder"], shortTitle: "Sağlık verisi gönder", systemImageName: "heart.fill")
        AppShortcut(intent: SprintIntent(), phrases: ["\(.applicationName) dört yüz metre"], shortTitle: "Mesafe koşusu", systemImageName: "figure.run")
    }
}
