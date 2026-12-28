import Foundation

/// Kardiyo ölçeri: kayıt satırlarından mesafe, hareket süresi, tırmanış ve kilometre bölümlerini çıkarır.
/// JavaScript karşılığı js/68-kardiyo-olcer.js; ikisi bulutta aynı veriyle karşılaştırılır (scripts/takip-deneme.*).
///
/// Satır: [t, tür, …]  t: saniye
///   0 konum:    [t, 0, enlem, boylam, doğruluk, rakım, rakım doğruluğu, hız, hız doğruluğu, barometre, nabız, kadans]  (bilinmeyen -1, barometrede -9999)
///   1 duraklat, 2 devam: [t, 1]
///   3 adım:     [t, 3, toplam adım, adımla ölçülen mesafe, nabız, kadans]
struct TrackMeter {
    let maxSpeed: Double
    private(set) var meters = 0.0
    private(set) var moving = 0.0
    private(set) var climb = 0.0
    private(set) var descent = 0.0
    private(set) var speed = 0.0
    private(set) var steps = 0.0
    /// Her kilometrenin bittiği an (duraklamalar düşülmüş saniye)
    private(set) var splits: [Double] = []
    private(set) var paused = false
    private(set) var pausedTotal = 0.0
    private(set) var pausedAt = 0.0
    let start: Double
    private(set) var lastTime: Double

    // Yumuşatılmış konum (rota çizgisi için)
    private(set) var lat = 0.0
    private(set) var lon = 0.0
    private var variance = -1.0
    private(set) var hasFix = false

    private var last: [Double]?      // son geçerli konum satırı
    private var anchor: [Double]?    // hızı ölçülemeyen noktalar için son sayılan yer
    private var height: Double?
    private var walked = -1.0        // adım sayacının son mesafesi ve anı
    private var walkedAt = 0.0
    private var byStep = false

    init(start: Double, maxSpeed: Double) {
        self.start = start
        self.maxSpeed = maxSpeed
        lastTime = start
    }

    static func distance(_ a: [Double], _ b: [Double]) -> Double {
        let r = Double.pi / 180, x = (b[3] - a[3]) * r * cos((a[2] + b[2]) / 2 * r), y = (b[2] - a[2]) * r
        return (x * x + y * y).squareRoot() * 6_371_000
    }

    /// Duraklamalar düşülmüş süre
    func clock(_ t: Double) -> Double { max(0, (paused ? min(t, pausedAt) : t) - start - pausedTotal) }

    mutating func add(_ row: [Double]) {
        guard row.count >= 2, row[0] >= lastTime - 1 else { return }
        let t = row[0]
        lastTime = max(lastTime, t)
        switch Int(row[1]) {
        case 1: if !paused { paused = true; pausedAt = t; speed = 0 }
        case 2: if paused { paused = false; pausedTotal += max(0, t - pausedAt); last = nil; anchor = nil; variance = -1; walked = -1 }
        case 3: if row.count >= 6 { walk(row) }
        case 0: if row.count >= 12 { locate(row) }
        default: break
        }
    }

    private mutating func advance(_ step: Double, from: Double, to: Double) {
        guard step > 0 else { return }
        let before = meters
        meters += step
        moving += to - from
        while Double(splits.count + 1) * 1000 <= meters {
            let m = Double(splits.count + 1) * 1000
            splits.append(clock(from + (m - before) / step * (to - from)))
        }
    }

    /// GPS yokken (tünel, salon) adım sayacının mesafesi sayılır
    private mutating func walk(_ r: [Double]) {
        steps = max(steps, r[2])
        let walkedAt = self.walkedAt
        defer { walked = r[3]; self.walkedAt = r[0] }
        guard !paused, walked >= 0, r[3] > walked else { return }
        let since = last.map { r[0] - $0[0] } ?? (r[0] - start - pausedTotal)
        guard since > 10 else { return }
        let step = r[3] - walked, from = max(last?[0] ?? start, walkedAt)
        advance(step, from: from, to: r[0])
        speed = min(maxSpeed, step / max(1, r[0] - from))
        byStep = true
    }

    private mutating func locate(_ r: [Double]) {
        guard !paused, r[4] >= 0, r[4] <= 50 else { return }
        smooth(r)
        rise(r)
        // Hızı ölçülemeyen noktada titreme çok olduğundan yumuşatılmış yer kullanılır
        var here = r; here[2] = lat; here[3] = lon
        guard let a = last, !byStep else { last = r; anchor = here; byStep = false; return }
        let dt = r[0] - a[0]
        guard dt > 0 else { return }
        func fine(_ x: [Double]) -> Bool { x[7] >= 0 && x[8] >= 0 && x[8] <= 1.5 }
        last = r
        let from = anchor ?? a, whole = r[0] - from[0], d = Self.distance(from, here)
        if dt > 30 {
            // Sinyal boşluğu: aradaki yol gerçekçiyse düz çizgi sayılır
            if d / dt <= maxSpeed { advance(d, from: a[0], to: r[0]) }
            anchor = here
            return
        }
        if fine(r) {
            let v0 = fine(a) ? a[7] : r[7]
            anchor = here
            guard r[7] <= maxSpeed else { return }
            let still = r[7] < 0.35 && v0 < 0.35
            speed = speed * 0.7 + (still ? 0 : r[7]) * 0.3
            if !still { advance((v0 + r[7]) / 2 * dt, from: a[0], to: r[0]) }
        } else if d >= max(8, min(r[4], 30)) {
            anchor = here
            guard d / whole <= maxSpeed else { return }
            speed = speed == 0 ? d / whole : speed * 0.6 + d / whole * 0.4
            advance(d, from: from[0], to: r[0])
        } else if whole > 12 { speed = 0 }
    }

    private mutating func smooth(_ r: [Double]) {
        let acc = max(3, r[4])
        if variance < 0 || r[0] - (last?[0] ?? r[0]) > 30 { lat = r[2]; lon = r[3]; variance = acc * acc; hasFix = true; return }
        let dt = max(0, r[0] - (last?[0] ?? r[0]))
        variance += dt * 9
        let k = variance / (variance + acc * acc)
        lat += k * (r[2] - lat)
        lon += k * (r[3] - lon)
        variance *= 1 - k
    }

    private mutating func rise(_ r: [Double]) {
        let baro = r[9] > -9000, h: Double
        if baro { h = r[9] } else if r[6] >= 0 && r[6] <= 15 { h = r[5] } else { return }
        guard let ref = height else { height = h; return }
        let need = baro ? 1.5 : 6
        if h - ref >= need { climb += h - ref; height = h } else if ref - h >= need { descent += ref - h; height = h }
    }
}

/// Sesli koç: kilometre, hedef, aralık ve hayalet cümleleri. Saf hesap; konuşan TrackRecorder.
struct TrackCoach {
    enum Goal { case free, distance(Double), time(Double), interval(work: Double, rest: Double, reps: Int) }
    let goal: Goal
    /// Hayaletin her 100 metredeki süresi (sn)
    let ghost: [Double]
    private var km = 0
    private var half = false
    private var done = false
    private var phase = -1

    init(goal: Goal, ghost: [Double]) { self.goal = goal; self.ghost = ghost }

    static func spoken(_ sec: Double) -> String {
        let s = Int(sec.rounded()), h = s / 3600, m = s % 3600 / 60, r = s % 60
        return [h > 0 ? "\(h) saat" : "", m > 0 ? "\(m) dakika" : "", r > 0 || s == 0 ? "\(r) saniye" : ""].filter { !$0.isEmpty }.joined(separator: " ")
    }

    /// Artı: hayaletin önündesin (sn)
    func lead(_ meters: Double, _ clock: Double) -> Double? {
        guard !ghost.isEmpty, meters > 0 else { return nil }
        let i = meters / 100, n = Int(i)
        guard n < ghost.count else { return nil }
        let a = n == 0 ? 0 : ghost[n - 1]
        return a + (ghost[n] - a) * (i - Double(n)) - clock
    }

    /// Hedefin 0–1 arası ilerlemesi; hedef yoksa -1
    func progress(_ meters: Double, _ clock: Double) -> Double {
        switch goal {
        case .free: return -1
        case .distance(let m): return min(1, meters / m)
        case .time(let s): return min(1, clock / s)
        case .interval(let w, let r, let n): return min(1, clock / ((w + r) * Double(n)))
        }
    }

    mutating func cues(meters: Double, clock: Double, splits: [Double]) -> [String] {
        var out: [String] = []
        if splits.count > km {
            km = splits.count
            let lap = splits[km - 1] - (km > 1 ? splits[km - 2] : 0)
            var s = "\(km) kilometre. Son kilometre \(Self.spoken(lap)). Toplam \(Self.spoken(splits[km - 1]))"
            if let l = lead(meters, clock), abs(l) >= 1 { s += ". Hayaletin \(Self.spoken(abs(l))) \(l > 0 ? "önündesin" : "gerisindesin")" }
            out.append(s)
        }
        switch goal {
        case .free: break
        case .distance, .time:
            let p = progress(meters, clock)
            if p >= 1, !done { done = true; half = true; out.append("Hedef tamam. Harika iş") } else if p >= 0.5, !half { half = true; out.append("Hedefin yarısı tamam") }
        case .interval(let w, let r, let n):
            let round = Int(clock / (w + r)), hard = clock - Double(round) * (w + r) < w
            let now = round >= n ? Int.max : round * 2 + (hard ? 0 : 1)
            if now != phase, !done {
                phase = now
                if round >= n { done = true; out.append("Aralıklar tamam. Soğumaya geç") } else { out.append(hard ? "Hızlan. \(round + 1). tekrar" : "Yavaşla. Toparlan") }
            }
        }
        return out
    }
}
