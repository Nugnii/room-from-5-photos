// Окно с peregovornaya-3d.html внутри. Самопроверка: <программа> --proverka кадр.png — печатает состояние страницы и сохраняет снимок.
import Cocoa
import WebKit

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
  var window: NSWindow!, web: WKWebView!
  let proverka = CommandLine.arguments.firstIndex(of: "--proverka").map { CommandLine.arguments[$0 + 1] }

  func applicationDidFinishLaunching(_ n: Notification) {
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1360, height: 860))
    web.navigationDelegate = self
    web.uiDelegate = self
    window = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = "Переговорная в 3D"
    window.minSize = NSSize(width: 420, height: 560)
    window.contentView = web
    window.center()
    let page = Bundle.main.url(forResource: "peregovornaya-3d", withExtension: "html")!
    web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    if proverka == nil { window.makeKeyAndOrderFront(nil); window.makeFirstResponder(web); NSApp.activate(ignoringOtherApps: true) } else { window.orderFrontRegardless() } // в закрытом окне macOS не рисует кадры
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }

  // ссылка на товар открывается в браузере, а не в окне комнаты
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
    if let u = a.request.url, u.scheme == "https" { NSWorkspace.shared.open(u) }
    return nil
  }

  func webView(_ w: WKWebView, didFinish nav: WKNavigation!) {
    guard let out = proverka else { return }
    DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
      w.evaluateJavaScript("JSON.stringify({svet: window.__ofis ? __ofis.cur.ok : null, zagruzka: !document.getElementById('load').hidden, tekst: document.getElementById('load').textContent})") { r, e in
        print(r ?? "нет ответа", e ?? "")
        w.takeSnapshot(with: nil) { img, _ in
          if let t = img?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) { try? p.write(to: URL(fileURLWithPath: out)) }
          exit(0)
        }
      }
    }
  }
}

let app = NSApplication.shared, delegate = App()
app.delegate = delegate
app.setActivationPolicy(delegate.proverka == nil ? .regular : .accessory)
let menu = NSMenu(), first = NSMenuItem(), sub = NSMenu(), winItem = NSMenuItem(), winMenu = NSMenu(title: "Окно")
sub.addItem(withTitle: "Завершить", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
winMenu.addItem(withTitle: "На весь экран", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
winMenu.addItem(withTitle: "Закрыть", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
first.submenu = sub; winItem.submenu = winMenu; menu.addItem(first); menu.addItem(winItem)
app.mainMenu = menu
app.run()
