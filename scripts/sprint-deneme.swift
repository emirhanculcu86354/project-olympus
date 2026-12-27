// Bulutta: swiftc SprintMeter.swift main.swift → sayıları js/61 ile aynı olmalı (scripts/sprint-deneme.js)
import Foundation
var rows: [String] = []
for (target, speed, factor) in [(400.0, 5.0, 1.0), (400.0, 4.7, 0.98), (1000.0, 3.6, 1.0)] {
    var m = SprintMeter(target: target, factor: factor, start: 2.3)
    var x = 0.0
    for i in 0..<600 {
        let t = Double(i), v = t < 3 ? 0 : t < 6 ? speed * (t - 2) / 4 : speed + sin(t) * 0.2
        x += v
        m.add(.init(t: t, lat: 39.92 + x / 111_195, lon: 32.85, acc: 6, speed: i % 50 == 7 ? -1 : v, speedAcc: 0.3))
        if m.finish != nil { break }
    }
    rows.append(String(format: "%.2f %.1f %d", m.finish ?? -1, m.meters, m.splits.count) + " " + String(format: "%.2f", m.splits.first ?? -1))
}
print(rows.joined(separator: " | "))
