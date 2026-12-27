import Foundation

/// Hedef mesafede kendini durduran ölçer. Konum farkları yerine GPS'in Doppler hızını zamana göre toplar;
/// kısa mesafede konum titremesinden çok daha az etkilenir. JavaScript karşılığı: js/61-mesafe-kosusu.js
struct SprintMeter {
    struct Sample { var t: Double; var lat: Double; var lon: Double; var acc: Double; var speed: Double; var speedAcc: Double }

    let target: Double
    /// Pistte yapılan ayar: gerçek mesafe / ölçülen mesafe
    let factor: Double
    let start: Double
    private(set) var meters = 0.0
    /// Her 100 metrenin geçildiği süre (sn)
    private(set) var splits: [Double] = []
    /// Hedefe varış süresi (sn)
    private(set) var finish: Double?
    private var last: Sample?

    init(target: Double, factor: Double, start: Double) {
        self.target = target
        self.factor = factor
        self.start = start
    }

    static func distance(_ a: Sample, _ b: Sample) -> Double {
        let r = Double.pi / 180, x = (b.lon - a.lon) * r * cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r
        return (x * x + y * y).squareRoot() * 6_371_000
    }

    mutating func add(_ s: Sample) {
        guard finish == nil else { return }
        guard let a = last else { last = s; return }
        guard s.t > a.t else { return }
        last = s
        guard s.t > start else { return }
        let from = max(a.t, start), dt = s.t - from, whole = s.t - a.t
        func fine(_ x: Sample) -> Bool { x.speed >= 0 && x.speedAcc >= 0 && x.speedAcc <= 1.5 }
        var step: Double
        if fine(s) {
            // Önceki hız yoksa ya da aralık uzunsa son hız kullanılır
            let v0 = fine(a) && whole < 4 ? a.speed : s.speed
            step = (v0 + s.speed) / 2 * dt
            if s.speed < 0.3 && v0 < 0.3 { step = 0 }
        } else {
            step = s.acc <= 25 ? min(Self.distance(a, s), 12 * whole) * dt / whole : 0
        }
        step *= factor
        guard step > 0 else { return }
        let before = meters
        meters += step
        func time(_ m: Double) -> Double { from + (m - before) / step * dt - start }
        while Double(splits.count + 1) * 100 <= min(meters, target) { splits.append(time(Double(splits.count + 1) * 100)) }
        if meters >= target { finish = time(target); meters = target }
    }
}
