import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

private let gold = Color(red: 0.90, green: 0.76, blue: 0.45)
private let ink = Color(red: 0.03, green: 0.03, blue: 0.04)

// MARK: Ayarlar
// Ücretsiz hesapta uygulama ile widget ortak depo kullanamadığı için bilgiler widget'ın kendi ayarından gelir.
enum Phase: Int, AppEnum {
    case one = 0, two, three
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Faz"
    static var caseDisplayRepresentations: [Phase: DisplayRepresentation] = [.one: "Faz 1", .two: "Faz 2", .three: "Faz 3"]
}

struct OlympusConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Olympus"
    static var description = IntentDescription("Günün antrenmanı ve mülakata kalan gün")

    @Parameter(title: "Faz", default: .one) var phase: Phase
    @Parameter(title: "Program başlangıcı") var start: Date?
    @Parameter(title: "Mülakat tarihi") var exam: Date?
}

struct DayEntry: TimelineEntry {
    let date: Date
    let config: OlympusConfig

    private func days(from a: Date, to b: Date) -> Int {
        let c = Calendar.current
        return c.dateComponents([.day], from: c.startOfDay(for: a), to: c.startOfDay(for: b)).day ?? 0
    }

    var workout: String {
        guard let start = config.start else { return "Başlangıç tarihini gir" }
        let plan = workoutPlan[config.phase.rawValue]
        return plan[max(0, days(from: start, to: date)) % plan.count]
    }

    var daysLeft: Int? {
        guard let exam = config.exam else { return nil }
        let n = days(from: date, to: exam)
        return n >= 0 ? n : nil
    }
}

struct Provider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> DayEntry { DayEntry(date: Date(), config: OlympusConfig()) }
    func snapshot(for config: OlympusConfig, in context: Context) async -> DayEntry { DayEntry(date: Date(), config: config) }
    func timeline(for config: OlympusConfig, in context: Context) async -> Timeline<DayEntry> {
        let today = Calendar.current.startOfDay(for: Date())
        let entries = (0..<7).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: today) }.map { DayEntry(date: $0, config: config) }
        return Timeline(entries: entries, policy: .atEnd)
    }
}

struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DayEntry

    private var left: String { entry.daysLeft.map { $0 == 0 ? "Bugün" : "\($0) gün" } ?? "—" }

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("Mülakat: \(left)")
        case .accessoryCircular:
            VStack(spacing: 0) {
                Text(entry.daysLeft.map(String.init) ?? "—").font(.system(size: 22, weight: .heavy)).minimumScaleFactor(0.6)
                Text("gün").font(.system(size: 11, weight: .semibold))
            }
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text(entry.workout).font(.headline).lineLimit(1)
                Text("Mülakat: \(left)").font(.subheadline)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            home
        }
    }

    private var home: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Bugün").font(.system(size: 12, weight: .semibold)).foregroundStyle(gold)
            Text(entry.workout).font(.system(size: 17, weight: .heavy)).foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(left).font(.system(size: 20, weight: .heavy)).foregroundStyle(.white).minimumScaleFactor(0.6).lineLimit(1)
                    Text("mülakat").font(.system(size: 11, weight: .medium)).foregroundStyle(.gray)
                }
                Spacer(minLength: 4)
                Button(intent: AddWaterIntent()) {
                    Label("250", systemImage: "drop.fill").font(.system(size: 12, weight: .bold)).labelStyle(.titleAndIcon)
                }
                .buttonStyle(.borderedProminent)
                .buttonBorderShape(.capsule)
                .controlSize(.small)
                .tint(Color(red: 0.16, green: 0.42, blue: 0.56))
                .accessibilityLabel("250 mililitre su ekle")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "OlympusToday", intent: OlympusConfig.self, provider: Provider()) { entry in
            TodayView(entry: entry).containerBackground(ink, for: .widget)
        }
        .configurationDisplayName("Bugün")
        .description("Günün antrenmanı, mülakata kalan gün ve su düğmesi")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

// MARK: Canlı antrenman
struct RestClock: View {
    let state: WorkoutAttributes.ContentState
    let stale: Bool

    var body: some View {
        if let until = state.restUntil, !stale, until > Date() {
            Text(timerInterval: Date()...until, countsDown: true).monospacedDigit().multilineTextAlignment(.trailing)
        } else {
            Text("Set").foregroundStyle(gold)
        }
    }
}

struct WorkoutLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutAttributes.self) { context in
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Label(context.attributes.title, systemImage: "dumbbell.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(gold)
                    Spacer()
                    Text(context.attributes.startedAt, style: .timer).font(.system(size: 13, weight: .semibold)).monospacedDigit()
                        .foregroundStyle(.gray).multilineTextAlignment(.trailing).frame(maxWidth: 70)
                }
                HStack(alignment: .center) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(context.state.exercise).font(.system(size: 19, weight: .heavy)).foregroundStyle(.white).lineLimit(1)
                        Text(resting(context) ? "Dinlen · sırada \(context.state.detail)" : "Sete başla · \(context.state.detail)")
                            .font(.system(size: 14, weight: .medium)).foregroundStyle(.gray).lineLimit(1)
                    }
                    Spacer(minLength: 8)
                    if resting(context) {
                        RestClock(state: context.state, stale: context.isStale).font(.system(size: 34, weight: .heavy)).foregroundStyle(.white).frame(maxWidth: 100)
                    }
                }
                ProgressView(value: Double(min(context.state.done, context.state.total)), total: Double(context.state.total)).tint(gold)
            }
            .padding(16)
            .activityBackgroundTint(ink)
            .activitySystemActionForegroundColor(gold)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Image(systemName: "dumbbell.fill").foregroundStyle(gold).padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    RestClock(state: context.state, stale: context.isStale).font(.system(size: 22, weight: .heavy)).frame(maxWidth: 80)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(context.state.exercise).font(.headline).lineLimit(1)
                        Text(context.state.detail).font(.subheadline).foregroundStyle(.gray)
                        ProgressView(value: Double(min(context.state.done, context.state.total)), total: Double(context.state.total)).tint(gold)
                    }
                }
            } compactLeading: {
                Image(systemName: "dumbbell.fill").foregroundStyle(gold)
            } compactTrailing: {
                RestClock(state: context.state, stale: context.isStale).font(.system(size: 14, weight: .bold)).frame(maxWidth: 46)
            } minimal: {
                Image(systemName: "dumbbell.fill").foregroundStyle(gold)
            }
        }
    }

    private func resting(_ context: ActivityViewContext<WorkoutAttributes>) -> Bool {
        guard let until = context.state.restUntil else { return false }
        return !context.isStale && until > Date()
    }
}

@main
struct OlympusWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        WorkoutLiveActivity()
    }
}
