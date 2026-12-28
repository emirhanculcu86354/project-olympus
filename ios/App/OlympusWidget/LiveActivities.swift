import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

// MARK: Antrenman
private struct Pill: View {
    let text: String
    var symbol: String?
    var filled = false
    var body: some View {
        HStack(spacing: 5) {
            if let symbol { Image(systemName: symbol).font(.system(size: 12, weight: .heavy)) }
            Text(text).font(.system(size: 14, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
        }
        .foregroundStyle(filled ? ink : .white)
        .frame(maxWidth: .infinity, minHeight: 38)
        .background(filled ? gold : Color.white.opacity(0.14), in: Capsule())
    }
}

private struct WorkoutState {
    let s: WorkoutAttributes.ContentState
    let resting: Bool
    init(_ context: ActivityViewContext<WorkoutAttributes>) {
        s = context.state
        resting = !context.isStale && (s.restUntil ?? .distantPast) > Date()
    }
    var range: ClosedRange<Date> { let end = s.restUntil ?? Date(); return min(s.restStart ?? Date(), end)...end }
    var finished: Bool { s.done >= s.total }
    /// Sıradaki hareket bilinmiyorsa kilit ekranından set tamamlanamaz
    var canComplete: Bool { !finished && (s.setNo < s.setCount || !s.next.isEmpty) && !s.exercise.isEmpty }
    var setLine: String { "Set \(s.setNo)/\(s.setCount)" + (s.load.isEmpty ? "" : " · \(s.load)") }
}

/// Geri sayan halka; süre bitene kadar kendi kendine ilerler
private struct RestRing: View {
    let w: WorkoutState
    let size: CGFloat
    var body: some View {
        ProgressView(timerInterval: w.range, countsDown: true) { EmptyView() } currentValueLabel: {
            Text(timerInterval: w.range, countsDown: true).font(.system(size: size * 0.29, weight: .heavy)).monospacedDigit().multilineTextAlignment(.center).minimumScaleFactor(0.6)
        }
        .progressViewStyle(.circular).tint(gold).frame(width: size, height: size)
    }
}

private struct SetDots: View {
    let s: WorkoutAttributes.ContentState
    var body: some View {
        HStack(spacing: 4) {
            ForEach(0..<min(8, s.setCount), id: \.self) { i in
                Capsule().fill(i < s.setNo - 1 ? gold : i == s.setNo - 1 ? Color.white : Color.white.opacity(0.2)).frame(height: 5)
            }
        }
        .accessibilityLabel("Set \(s.setNo), toplam \(s.setCount)")
    }
}

private struct WorkoutButtons: View {
    let w: WorkoutState
    var body: some View {
        HStack(spacing: 8) {
            if w.resting {
                // Süre bitince iOS bu görünümü geç yenileyebilir; set tamamlama o yüzden dinlenirken de durur
                Button(intent: ExtendRestIntent()) { Pill(text: "+15 sn") }
                Button(intent: SkipRestIntent()) { Pill(text: "Atla") }
                if w.canComplete { Button(intent: CompleteSetIntent()) { Pill(text: "Set tamam", filled: true) } }
            } else if w.canComplete {
                Button(intent: CompleteSetIntent()) { Pill(text: "Set tamam", symbol: "checkmark", filled: true) }
            } else {
                Text(w.finished ? "Tüm setler tamam. Bitirmek için Olympus'u aç." : "Devam etmek için Olympus'u aç.").font(.system(size: 13, weight: .semibold)).foregroundStyle(soft)
            }
        }
        .buttonStyle(.plain)
    }
}

struct WorkoutLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutAttributes.self) { context in
            let w = WorkoutState(context)
            VStack(spacing: 13) {
                HStack(spacing: 14) {
                    if w.resting {
                        RestRing(w: w, size: 64)
                    } else {
                        ZStack {
                            Circle().stroke(Color.white.opacity(0.14), lineWidth: 6)
                            Circle().trim(from: 0, to: Double(w.s.done) / Double(max(1, w.s.total))).stroke(gold, style: StrokeStyle(lineWidth: 6, lineCap: .round)).rotationEffect(.degrees(-90))
                            VStack(spacing: -1) {
                                Text("\(w.s.done)").font(.system(size: 20, weight: .heavy))
                                Text("/\(w.s.total)").font(.system(size: 10, weight: .bold)).foregroundStyle(soft)
                            }
                        }
                        .frame(width: 60, height: 60).padding(2)
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(w.resting ? "Sırada" : context.attributes.title).font(.system(size: 13, weight: .bold)).foregroundStyle(gold).lineLimit(1)
                            Spacer(minLength: 6)
                            Text(context.attributes.startedAt, style: .timer).font(.system(size: 13, weight: .semibold)).monospacedDigit().foregroundStyle(soft).multilineTextAlignment(.trailing).frame(maxWidth: 64)
                        }
                        Text(w.s.exercise.isEmpty ? "Antrenman" : w.s.exercise).font(.system(size: 20, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.75)
                        Text(w.setLine).font(.system(size: 14, weight: .semibold)).foregroundStyle(soft).lineLimit(1)
                    }
                }
                SetDots(s: w.s)
                WorkoutButtons(w: w)
            }
            .foregroundStyle(.white)
            .padding(16)
            .activityBackgroundTint(ink)
            .activitySystemActionForegroundColor(gold)
        } dynamicIsland: { context in
            let w = WorkoutState(context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    if w.resting { RestRing(w: w, size: 54).padding(.leading, 4) }
                    else { Image(systemName: "dumbbell.fill").font(.system(size: 22, weight: .bold)).foregroundStyle(ink).frame(width: 50, height: 50).background(gold, in: Circle()).padding(.leading, 4) }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 0) {
                        Text("\(w.s.done)/\(w.s.total)").font(.system(size: 20, weight: .heavy)).monospacedDigit()
                        Text("set").font(.system(size: 12, weight: .semibold)).foregroundStyle(soft)
                    }
                    .padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 2) {
                        Text(w.s.exercise.isEmpty ? context.attributes.title : w.s.exercise).font(.system(size: 17, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.7)
                        Text(w.setLine).font(.system(size: 13, weight: .semibold)).foregroundStyle(soft).lineLimit(1)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 10) { SetDots(s: w.s); WorkoutButtons(w: w) }.padding(.top, 6)
                }
            } compactLeading: {
                HStack(spacing: 4) {
                    Image(systemName: w.resting ? "timer" : "dumbbell.fill").foregroundStyle(gold)
                    if !w.resting { Text("\(w.s.setNo)/\(w.s.setCount)").font(.system(size: 14, weight: .heavy)).monospacedDigit() }
                }
            } compactTrailing: {
                if w.resting { Text(timerInterval: w.range, countsDown: true).font(.system(size: 14, weight: .heavy)).monospacedDigit().foregroundStyle(gold).multilineTextAlignment(.trailing).frame(maxWidth: 44) }
                else {
                    ProgressView(value: Double(w.s.done), total: Double(max(1, w.s.total))).progressViewStyle(.circular).tint(gold).frame(width: 20, height: 20)
                }
            } minimal: {
                if w.resting { ProgressView(timerInterval: w.range, countsDown: true) { EmptyView() } currentValueLabel: { Image(systemName: "timer").font(.system(size: 9, weight: .bold)) }.progressViewStyle(.circular).tint(gold) }
                else { Image(systemName: "dumbbell.fill").foregroundStyle(gold) }
            }
            .keylineTint(gold)
        }
    }
}

// MARK: Koşu, bisiklet, keşif

private let ember = Color(red: 1.0, green: 0.48, blue: 0.27)

private struct TrackText {
    let a: TrackAttributes
    let s: TrackAttributes.ContentState
    private static let tr = Locale(identifier: "tr_TR")
    var distance: String { (s.meters / 1000).formatted(.number.precision(.fractionLength(2)).locale(Self.tr)) }
    private func rate(_ v: Double) -> String {
        guard v > 0.4 else { return "–" }
        if a.showsSpeed { return (v * 3.6).formatted(.number.precision(.fractionLength(1)).locale(Self.tr)) }
        let sec = Int(1000 / v)
        return "\(sec / 60):" + String(format: "%02d", sec % 60)
    }
    var pace: String { rate(s.speed) }
    var average: String { rate(s.average) }
    var paceUnit: String { a.showsSpeed ? "km/s" : "tempo" }
    var lead: String? { s.lead.map { "\($0 >= 0 ? "+" : "−")\(abs($0)) sn" } }
}

private struct TrackClock: View {
    let s: TrackAttributes.ContentState
    var body: some View {
        if s.paused { Text(Duration.seconds(s.elapsed).formatted(.time(pattern: s.elapsed >= 3600 ? .hourMinuteSecond : .minuteSecond))) }
        else { Text(s.timerStart, style: .timer) }
    }
}

/// Geçilen yol: eski bölümü sönük, son bölümü parlak
private struct RouteLine: View {
    let path: [Int]
    var width: CGFloat = 3.5
    var body: some View {
        Canvas { g, size in
            let n = path.count / 2
            guard n > 1 else { return }
            let side = min(size.width, size.height) - 10, ox = (size.width - side) / 2, oy = (size.height - side) / 2
            func at(_ i: Int) -> CGPoint { CGPoint(x: ox + CGFloat(path[i * 2]) / 99 * side, y: oy + CGFloat(path[i * 2 + 1]) / 99 * side) }
            for i in 1..<n {
                var p = Path()
                p.move(to: at(i - 1))
                p.addLine(to: at(i))
                g.stroke(p, with: .color(ember.opacity(0.35 + 0.65 * Double(i) / Double(n))), style: StrokeStyle(lineWidth: width, lineCap: .round))
            }
            let e = at(n - 1)
            g.fill(Path(ellipseIn: CGRect(x: e.x - 7, y: e.y - 7, width: 14, height: 14)), with: .color(gold.opacity(0.35)))
            g.fill(Path(ellipseIn: CGRect(x: e.x - 4, y: e.y - 4, width: 8, height: 8)), with: .color(.white))
        }
        .accessibilityHidden(true)
    }
}

private struct Metric<V: View>: View {
    let label: String
    @ViewBuilder var value: V
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            value.font(.system(size: 19, weight: .heavy)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7)
            Text(label).font(.system(size: 12, weight: .semibold)).foregroundStyle(soft)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct TrackMetrics: View {
    let t: TrackText
    var body: some View {
        HStack(spacing: 10) {
            Metric(label: "süre") { TrackClock(s: t.s) }
            Metric(label: t.paceUnit) { Text(t.pace) }
            if t.s.pulse > 0 { Metric(label: "nabız") { Text("\(t.s.pulse)") } } else { Metric(label: "ortalama") { Text(t.average) } }
        }
    }
}

private struct GoalBar: View {
    let value: Double
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(.white.opacity(0.14))
                Capsule().fill(LinearGradient(colors: [ember, gold], startPoint: .leading, endPoint: .trailing)).frame(width: max(6, g.size.width * value))
            }
        }
        .frame(height: 6)
    }
}

private struct TrackButton: View {
    let paused: Bool
    var body: some View {
        Button(intent: ToggleTrackIntent()) {
            Image(systemName: paused ? "play.fill" : "pause.fill").font(.system(size: 17, weight: .heavy)).foregroundStyle(ink).frame(width: 44, height: 44).background(paused ? gold : .white, in: Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(paused ? "Devam et" : "Duraklat")
    }
}

struct TrackLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TrackAttributes.self) { context in
            let t = TrackText(a: context.attributes, s: context.state), sprint = context.attributes.title.hasSuffix("metre")
            VStack(alignment: .leading, spacing: 11) {
                HStack(spacing: 14) {
                    if context.state.path.count > 3 {
                        RouteLine(path: context.state.path).frame(width: 74, height: 74).background(.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                    } else {
                        Image(systemName: context.attributes.symbol).font(.system(size: 30, weight: .bold)).foregroundStyle(ember).frame(width: 74, height: 74).background(.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(spacing: 6) {
                            Text(context.state.paused ? "Duraklatıldı" : context.attributes.title).foregroundStyle(context.state.paused ? gold : soft)
                            if let lead = t.lead { Text(lead).foregroundStyle((context.state.lead ?? 0) >= 0 ? gold : ember) }
                        }
                        .font(.system(size: 13, weight: .bold))
                        HStack(alignment: .firstTextBaseline, spacing: 4) {
                            Text(t.distance).font(.system(size: 44, weight: .heavy)).monospacedDigit().contentTransition(.numericText())
                            Text("km").font(.system(size: 16, weight: .bold)).foregroundStyle(soft)
                        }
                    }
                    Spacer(minLength: 0)
                    if !sprint { TrackButton(paused: context.state.paused) }
                }
                TrackMetrics(t: t)
                if context.state.goal >= 0 { GoalBar(value: context.state.goal) }
            }
            .foregroundStyle(.white)
            .padding(14)
            .activityBackgroundTint(ink)
            .activitySystemActionForegroundColor(gold)
        } dynamicIsland: { context in
            let t = TrackText(a: context.attributes, s: context.state), sprint = context.attributes.title.hasSuffix("metre")
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Group {
                        if context.state.path.count > 3 { RouteLine(path: context.state.path, width: 3) } else { Image(systemName: context.attributes.symbol).font(.system(size: 24, weight: .bold)).foregroundStyle(ember) }
                    }
                    .frame(width: 58, height: 58)
                }
                DynamicIslandExpandedRegion(.center) {
                    HStack(alignment: .firstTextBaseline, spacing: 3) {
                        Text(t.distance).font(.system(size: 36, weight: .heavy)).monospacedDigit().contentTransition(.numericText())
                        Text("km").font(.system(size: 14, weight: .bold)).foregroundStyle(soft)
                    }
                    .padding(.top, 8)
                }
                DynamicIslandExpandedRegion(.trailing) { if !sprint { TrackButton(paused: context.state.paused).padding(.top, 8) } }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 9) {
                        TrackMetrics(t: t)
                        if context.state.goal >= 0 { GoalBar(value: context.state.goal) }
                    }
                    .padding(.horizontal, 6)
                }
            } compactLeading: {
                if context.state.paused { Image(systemName: "pause.fill").foregroundStyle(gold) }
                else if context.state.path.count > 7 { RouteLine(path: context.state.path, width: 2).frame(width: 24, height: 24) }
                else { Image(systemName: context.attributes.symbol).foregroundStyle(ember) }
            } compactTrailing: {
                Text(t.distance).font(.system(size: 14, weight: .heavy)).monospacedDigit().foregroundStyle(gold)
            } minimal: {
                Image(systemName: context.attributes.symbol).foregroundStyle(ember)
            }
            .keylineTint(ember)
        }
    }
}
