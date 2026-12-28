import AppIntents
import SwiftUI
import WidgetKit

let gold = Color(red: 0.90, green: 0.76, blue: 0.45)
let ink = Color(red: 0.03, green: 0.03, blue: 0.04)
let sky = Color(red: 0.35, green: 0.78, blue: 0.98)
let ember = Color(red: 1.0, green: 0.54, blue: 0.24)
let soft = Color.white.opacity(0.62)

func dayCount(from a: Date, to b: Date) -> Int {
    let c = Calendar.current
    return c.dateComponents([.day], from: c.startOfDay(for: a), to: c.startOfDay(for: b)).day ?? 0
}

func link(_ name: String) -> URL { URL(string: "olympus://git?x=\(name)")! }

// MARK: Ayarlar
// Ücretsiz hesapta uygulama ile widget ortak depo kullanamadığı için bilgiler widget'ın kendi ayarından gelir.
enum Phase: Int, AppEnum {
    case one = 0, two, three
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Faz"
    static var caseDisplayRepresentations: [Phase: DisplayRepresentation] = [.one: "Faz 1", .two: "Faz 2", .three: "Faz 3"]
}

enum Branch: Int, AppEnum {
    case tsk = 0, jandarma, polis
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Kurum"
    static var caseDisplayRepresentations: [Branch: DisplayRepresentation] = [.tsk: "TSK", .jandarma: "Jandarma", .polis: "Polis"]
}

struct OlympusConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Olympus"
    static var description = IntentDescription("Günün antrenmanı ve mülakata kalan gün")
    @Parameter(title: "Faz", default: .one) var phase: Phase
    @Parameter(title: "Program başlangıcı") var start: Date?
    @Parameter(title: "Mülakat tarihi") var exam: Date?
}

struct ProgramConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Haftalık program"
    @Parameter(title: "Faz", default: .one) var phase: Phase
    @Parameter(title: "Program başlangıcı") var start: Date?
}

struct ExamConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Mülakat sayacı"
    @Parameter(title: "Mülakat tarihi") var exam: Date?
}

struct QuestionConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Günün sorusu"
    @Parameter(title: "Kurum", default: .tsk) var branch: Branch
}

struct CampConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Kamp sayacı"
    @Parameter(title: "Nereye?") var place: String?
    @Parameter(title: "Gidiş tarihi") var date: Date?
}

// MARK: Zaman çizelgesi (her gece yarısı yenilenir)
struct Entry<C: WidgetConfigurationIntent>: TimelineEntry {
    let date: Date
    let config: C
}

struct DailyProvider<C: WidgetConfigurationIntent>: AppIntentTimelineProvider {
    /// Gün içindeki yenileme saatleri
    var hours: [Int] = [0]
    func placeholder(in context: Context) -> Entry<C> { Entry(date: Date(), config: C()) }
    func snapshot(for config: C, in context: Context) async -> Entry<C> { Entry(date: Date(), config: config) }
    func timeline(for config: C, in context: Context) async -> Timeline<Entry<C>> {
        let calendar = Calendar.current, today = calendar.startOfDay(for: Date())
        var dates = [Date()]
        for day in 0..<4 {
            for hour in hours {
                if let base = calendar.date(byAdding: .day, value: day, to: today), let d = calendar.date(byAdding: .hour, value: hour, to: base), d > Date() { dates.append(d) }
            }
        }
        return Timeline(entries: dates.map { Entry(date: $0, config: config) }, policy: .atEnd)
    }
}

func planName(_ phase: Phase, _ start: Date?, on date: Date) -> String? {
    guard let start else { return nil }
    let plan = workoutPlan[phase.rawValue]
    return plan[max(0, dayCount(from: start, to: date)) % plan.count]
}

func isRest(_ name: String) -> Bool { name.localizedCaseInsensitiveContains("dinlenme") }

// MARK: Bugün
struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry<OlympusConfig>

    private var workout: String { planName(entry.config.phase, entry.config.start, on: entry.date) ?? "Tarihini gir" }
    private var days: Int? { entry.config.exam.map { dayCount(from: entry.date, to: $0) }.flatMap { $0 >= 0 ? $0 : nil } }
    private var left: String { days.map { $0 == 0 ? "Bugün" : "\($0) gün" } ?? "—" }

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("Bugün: \(workout)")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Label("Olympus", systemImage: "dumbbell.fill").font(.caption2)
                Text(workout).font(.headline).lineLimit(1)
                Text("Mülakat: \(left)").font(.subheadline)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(alignment: .leading, spacing: 4) {
                Image(systemName: isRest(workout) ? "moon.zzz.fill" : "dumbbell.fill").font(.system(size: 15, weight: .bold)).foregroundStyle(gold)
                Text(workout).font(.system(size: 19, weight: .heavy)).foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.75)
                Spacer(minLength: 0)
                HStack(alignment: .bottom) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(left).font(.system(size: 17, weight: .heavy)).foregroundStyle(.white).minimumScaleFactor(0.6).lineLimit(1)
                        Text("mülakata").font(.system(size: 11, weight: .medium)).foregroundStyle(soft)
                    }
                    Spacer(minLength: 4)
                    Button(intent: AddWaterIntent()) { Image(systemName: "drop.fill").font(.system(size: 15, weight: .bold)).foregroundStyle(ink).frame(width: 34, height: 34).background(sky, in: Circle()) }
                        .buttonStyle(.plain).accessibilityLabel("250 mililitre su ekle")
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusToday", intent: OlympusConfig.self, provider: DailyProvider<OlympusConfig>()) { entry in
            TodayView(entry: entry).widgetURL(link("ac")).containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Bugün")
        .description("Günün antrenmanı, mülakata kalan gün ve su düğmesi")
        .supportedFamilies([.systemSmall, .accessoryInline, .accessoryRectangular])
    }
}

// MARK: Haftalık program
struct WeekView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry<ProgramConfig>

    private var week: [(Date, String)] {
        (0..<(family == .systemLarge ? 7 : 4)).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: entry.date) }
            .map { ($0, planName(entry.config.phase, entry.config.start, on: $0) ?? "—") }
    }

    var body: some View {
        if entry.config.start == nil {
            Text("Widget'a basılı tut, Widget'ı Düzenle'den program başlangıcını seç.").font(.system(size: 14, weight: .semibold)).foregroundStyle(soft)
        } else {
            VStack(spacing: 0) {
                ForEach(Array(week.enumerated()), id: \.offset) { i, day in
                    HStack(spacing: 12) {
                        Text(i == 0 ? "Bugün" : day.0.formatted(.dateTime.weekday(.abbreviated).locale(Locale(identifier: "tr_TR"))))
                            .font(.system(size: 13, weight: .bold)).foregroundStyle(i == 0 ? ink : soft).frame(width: 52, alignment: .leading)
                        Text(day.1).font(.system(size: 15, weight: i == 0 ? .heavy : .semibold)).foregroundStyle(i == 0 ? ink : isRest(day.1) ? soft : .white).lineLimit(1).minimumScaleFactor(0.8)
                        Spacer(minLength: 0)
                        if isRest(day.1) { Image(systemName: "moon.zzz.fill").font(.system(size: 11)).foregroundStyle(i == 0 ? ink : soft) }
                    }
                    .padding(.horizontal, 12)
                    .frame(maxHeight: .infinity)
                    .background(i == 0 ? gold : .clear, in: RoundedRectangle(cornerRadius: 11, style: .continuous))
                }
            }
        }
    }
}

struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusWeek", intent: ProgramConfig.self, provider: DailyProvider<ProgramConfig>()) { entry in
            WeekView(entry: entry).widgetURL(link("ac")).containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Haftalık program")
        .description("Önündeki günlerin antrenmanları")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

// MARK: Mülakat sayacı
struct ExamView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry<ExamConfig>
    private var days: Int? { entry.config.exam.map { max(0, dayCount(from: entry.date, to: $0)) } }
    /// Son 180 günün ne kadarı geçti
    private var progress: Double { days.map { 1 - min(1, Double($0) / 180) } ?? 0 }

    var body: some View {
        if family == .accessoryCircular {
            Gauge(value: progress) { Text("gün") } currentValueLabel: { Text(days.map(String.init) ?? "—") }.gaugeStyle(.accessoryCircular)
        } else {
            ZStack {
                Circle().stroke(.white.opacity(0.1), lineWidth: 9)
                Circle().trim(from: 0, to: progress).stroke(gold, style: StrokeStyle(lineWidth: 9, lineCap: .round)).rotationEffect(.degrees(-90))
                VStack(spacing: -2) {
                    Text(days.map(String.init) ?? "—").font(.system(size: 40, weight: .heavy)).foregroundStyle(.white).minimumScaleFactor(0.6).lineLimit(1)
                    Text(days == nil ? "tarih gir" : "gün kaldı").font(.system(size: 12, weight: .semibold)).foregroundStyle(soft)
                }
                .padding(16)
            }
            .padding(4)
        }
    }
}

struct ExamWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusExam", intent: ExamConfig.self, provider: DailyProvider<ExamConfig>()) { entry in
            ExamView(entry: entry).widgetURL(link("salon")).containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Mülakat sayacı")
        .description("Mülakata kalan gün; dokununca Mülakat Salonu açılır")
        .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}

// MARK: Günün sorusu
private let openKey = "openQuestion"

struct FlipAnswerIntent: AppIntent {
    static var title: LocalizedStringResource = "Cevabı göster"
    static var isDiscoverable = false
    @Parameter(title: "Soru") var question: String
    init() {}
    init(_ question: String) { self.question = question }
    func perform() async throws -> some IntentResult {
        // Widget'ın kendi deposu; uygulamayla paylaşılmaz
        let d = UserDefaults.standard
        d.set(d.string(forKey: openKey) == question ? nil : question, forKey: openKey)
        return .result()
    }
}

struct QuestionView: View {
    let entry: Entry<QuestionConfig>
    private var card: [String] {
        let list = interviewCards[entry.config.branch.rawValue]
        // Her saat başı bir soru. Adım, soru sayısını bölmeyen bir asal: bütün sorular dönmeden aynısı gelmez, ardışıklar aynı konudan olmaz
        let slot = Int(entry.date.timeIntervalSince1970 / 3600), step = [37, 41, 43, 47].first { list.count % $0 != 0 } ?? 1
        return list[(slot % list.count) * step % list.count]
    }

    var body: some View {
        let open = UserDefaults.standard.string(forKey: openKey) == card[0]
        VStack(alignment: .leading, spacing: 8) {
            Text(card[0]).font(.system(size: open ? 13 : 18, weight: .heavy)).foregroundStyle(open ? soft : .white).lineLimit(open ? 2 : 4).minimumScaleFactor(0.8)
            if open { Text(card[1]).font(.system(size: 14, weight: .medium)).foregroundStyle(.white).minimumScaleFactor(0.65) }
            if open, card.count > 2 { Text("Kaynak: \(card[2])").font(.system(size: 11, weight: .medium)).foregroundStyle(soft).lineLimit(1) }
            Spacer(minLength: 0)
            Button(intent: FlipAnswerIntent(card[0])) {
                Text(open ? "Soruya dön" : "Cevabı göster").font(.system(size: 13, weight: .bold)).foregroundStyle(open ? .white : ink)
                    .padding(.horizontal, 14).padding(.vertical, 7).background(open ? Color.white.opacity(0.14) : gold, in: Capsule())
            }
            .buttonStyle(.plain)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct QuestionWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusQuestion", intent: QuestionConfig.self, provider: DailyProvider<QuestionConfig>(hours: Array(0..<24))) { entry in
            QuestionView(entry: entry).widgetURL(link("today")).containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Günün sorusu")
        .description("Her saat yeni bir mülakat sorusu; cevabı ve kaynağı widget'ta açılır")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

// MARK: Hızlı işlemler
struct ActionsProvider: TimelineProvider {
    struct Item: TimelineEntry { let date: Date }
    func placeholder(in context: Context) -> Item { Item(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (Item) -> Void) { completion(Item(date: Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Item>) -> Void) { completion(Timeline(entries: [Item(date: Date())], policy: .never)) }
}

struct ActionsWidget: Widget {
    private let items: [(String, String, String, Color)] = [
        ("start", "Antrenman", "dumbbell.fill", gold), ("run", "Koşu", "figure.run", .green), ("sprint", "400 m", "stopwatch.fill", sky), ("kamp", "Kamp", "tent.fill", ember)
    ]
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "OlympusActions", provider: ActionsProvider()) { _ in
            HStack(spacing: 10) {
                ForEach(items, id: \.0) { item in
                    Link(destination: link(item.0)) {
                        VStack(spacing: 9) {
                            Image(systemName: item.2).font(.system(size: 22, weight: .bold)).foregroundStyle(ink).frame(width: 54, height: 54).background(item.3, in: Circle())
                            Text(item.1).font(.system(size: 12, weight: .bold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.8)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
            .containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Hızlı işlemler")
        .description("Antrenman, koşu, 400 metre ve kamp")
        .supportedFamilies([.systemMedium])
    }
}

// MARK: Kamp sayacı
struct CampView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry<CampConfig>
    private var days: Int? { entry.config.date.map { dayCount(from: entry.date, to: $0) } }
    private var place: String { entry.config.place.flatMap { $0.isEmpty ? nil : $0 } ?? "Kamp" }
    private var left: String { days.map { $0 > 1 ? "\($0) gün kaldı" : $0 == 1 ? "Yarın" : $0 == 0 ? "Bugün" : "Güzel geçti" } ?? "Tarihini gir" }

    var body: some View {
        if family == .accessoryRectangular {
            VStack(alignment: .leading) { Label(place, systemImage: "tent.fill").font(.headline).lineLimit(1); Text(left).font(.subheadline) }.frame(maxWidth: .infinity, alignment: .leading)
        } else {
            VStack(alignment: .leading, spacing: 2) {
                Text(place).font(.system(size: 20, weight: .heavy, design: .serif)).foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.7)
                Text(left).font(.system(size: 14, weight: .bold)).foregroundStyle(Color(red: 1, green: 0.82, blue: 0.6))
                Spacer(minLength: 0)
                HStack(alignment: .bottom, spacing: 6) {
                    Image(systemName: "tree.fill").font(.system(size: 34)).foregroundStyle(Color(red: 0.06, green: 0.17, blue: 0.12))
                    Image(systemName: "tent.fill").font(.system(size: 38)).foregroundStyle(ember)
                    Image(systemName: "flame.fill").font(.system(size: 16)).foregroundStyle(.yellow)
                    Spacer(minLength: 0)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

struct CampWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusCamp", intent: CampConfig.self, provider: DailyProvider<CampConfig>()) { entry in
            CampView(entry: entry).widgetURL(link("kamp")).containerBackground(for: .widget) {
                LinearGradient(colors: [Color(red: 0.11, green: 0.15, blue: 0.28), Color(red: 0.55, green: 0.29, blue: 0.38), Color(red: 0.09, green: 0.2, blue: 0.15)], startPoint: .top, endPoint: .bottom)
            }
        }
        .configurationDisplayName("Kamp sayacı")
        .description("Bir sonraki kampına kalan gün")
        .supportedFamilies([.systemSmall, .accessoryRectangular])
    }
}

@main
struct OlympusWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        WeekWidget()
        ExamWidget()
        QuestionWidget()
        ActionsWidget()
        CampWidget()
        WorkoutLiveActivity()
        TrackLiveActivity()
    }
}
