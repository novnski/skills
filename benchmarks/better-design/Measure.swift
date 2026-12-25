// Offscreen SwiftUI component. Record resolved layout in points, independently of the rules.
import AppKit
import SwiftUI

final class Evidence {
    var boxes: [String: [String: Any]] = [:]
    func record(_ key: String, _ frame: CGRect, radius: CGFloat?) -> Color {
        var values = ["x": frame.minX, "y": frame.minY, "width": frame.width, "height": frame.height]
        values["radius"] = radius
        var attributes: [String: Any] = values
        if key == "image" { attributes["parent"] = "panel" }
        attributes["role"] = ["title": "heading", "note": "text", "panel": "panel", "image": "art"][key]
        boxes[key] = attributes
        return Color.clear
    }
}

extension View {
    func observed(_ key: String, _ evidence: Evidence, radius: CGFloat? = nil) -> some View {
        background(GeometryReader { proxy in
            evidence.record(key, proxy.frame(in: .named("sample")), radius: radius)
        })
    }
}

@main struct Capture {
    @MainActor static func main() throws {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let id = CommandLine.arguments[1]
        let drift = id.hasSuffix("drift")
        let evidence = Evidence()
        let inner: CGFloat = drift ? 4 : 12
        let outer: CGFloat = 20
        let view = VStack(alignment: .leading, spacing: 10) {
            Text("Field recordings").font(.headline).observed("title", evidence)
            Text("Riverbank, morning").observed("note", evidence).padding(.leading, drift ? 6 : 0)
            RoundedRectangle(cornerRadius: inner, style: .circular).fill(Color.orange)
                .frame(width: 200, height: 80).observed("image", evidence, radius: inner)
                .padding(8)
                .background(RoundedRectangle(cornerRadius: outer, style: .circular).fill(Color.indigo))
                .observed("panel", evidence, radius: outer)
        }.padding().coordinateSpace(name: "sample")
        let renderer = ImageRenderer(content: view)
        renderer.scale = 2
        guard let image = renderer.cgImage else { fatalError("no render") }
        try NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
            .write(to: URL(fileURLWithPath: id + ".png"))
        let data = try JSONSerialization.data(withJSONObject: ["unit": "pt", "nodes": evidence.boxes],
                                              options: [.prettyPrinted, .sortedKeys])
        try data.write(to: URL(fileURLWithPath: id + ".json"))
    }
}
