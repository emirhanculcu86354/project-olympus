import Foundation
struct Case: Decodable { let name: String, max: Double, goal: [Double], ghost: [Double], rows: [[Double]] }
let cases = try! JSONDecoder().decode([Case].self, from: FileHandle.standardInput.readDataToEndOfFile())
func f(_ x: Double, _ n: Int) -> String { String(format: "%.\(n)f", x) }
for c in cases {
    var m = TrackMeter(start: 1000, maxSpeed: c.max), said: [String] = []
    let goal: TrackCoach.Goal = c.goal[0] == 1 ? .distance(c.goal[1]) : c.goal[0] == 2 ? .time(c.goal[1]) : c.goal[0] == 3 ? .interval(work: c.goal[1], rest: c.goal[2], reps: Int(c.goal[3])) : .free
    var coach = TrackCoach(goal: goal, ghost: c.ghost)
    for r in c.rows { m.add(r); said += coach.cues(meters: m.meters, clock: m.clock(r[0]), splits: m.splits) }
    print("\(c.name) \(f(m.meters, 1)) \(f(m.moving, 0)) \(f(m.clock(m.lastTime), 0)) \(f(m.climb, 1)) \(f(m.descent, 1)) \(f(m.speed, 2)) \(f(m.lat, 6)) \(f(m.lon, 6)) [\(m.splits.map { f($0, 1) }.joined(separator: ","))] \(said.joined(separator: "|"))")
}
