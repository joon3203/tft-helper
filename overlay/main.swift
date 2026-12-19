// 롤체 헬퍼 오버레이 — 게임(전체화면 포함) 위에 항상 떠 있는 창
// 단축키: ⌥⌘T 보이기/숨기기 · ⌥⌘[ / ⌥⌘] 투명도 · ⌥⌘C 클릭 통과(게임 클릭 방해 안 함)
import Cocoa
import WebKit
import Carbon.HIToolbox

final class OverlayPanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, NSWindowDelegate {
    var panel: OverlayPanel!
    var web: WKWebView!
    var clickThrough = false
    var hotKeys: [EventHotKeyRef?] = []
    let defaults = UserDefaults.standard
    let storeKey = "webLocalStorage"

    func webRoot() -> URL? {
        // 1) .app 옆 폴더(TFTHelper)의 index.html — 데이터 갱신이 바로 반영됨
        let sibling = Bundle.main.bundleURL.deletingLastPathComponent()
        if FileManager.default.fileExists(atPath: sibling.appendingPathComponent("index.html").path) { return sibling }
        // 2) 번들 안에 복사된 web 폴더
        if let res = Bundle.main.resourceURL?.appendingPathComponent("web"),
           FileManager.default.fileExists(atPath: res.appendingPathComponent("index.html").path) { return res }
        return nil
    }

    func applicationDidFinishLaunching(_ n: Notification) {
        let rect = NSRect(x: 0, y: 0, width: 400, height: 760)
        panel = OverlayPanel(contentRect: rect,
                             styleMask: [.titled, .closable, .resizable, .miniaturizable, .nonactivatingPanel, .utilityWindow],
                             backing: .buffered, defer: false)
        panel.isFloatingPanel = true                    // (이게 level 을 .floating 으로 덮어써서 먼저 설정)
        panel.level = .screenSaver                      // 전체화면 게임 위
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        panel.hidesOnDeactivate = false
        panel.becomesKeyOnlyIfNeeded = false
        panel.isMovableByWindowBackground = false
        panel.minSize = NSSize(width: 300, height: 260)
        panel.delegate = self
        panel.backgroundColor = NSColor(calibratedRed: 0.05, green: 0.07, blue: 0.09, alpha: 1)
        let alpha = defaults.object(forKey: "alpha") as? Double ?? 0.92
        panel.alphaValue = CGFloat(alpha)
        if !panel.setFrameUsingName("TFTOverlay") {
            if let s = NSScreen.main?.visibleFrame {
                panel.setFrameOrigin(NSPoint(x: s.maxX - rect.width - 16, y: s.maxY - rect.height - 16))
            }
        }
        panel.setFrameAutosaveName("TFTOverlay")

        // ---- WebView + localStorage 를 UserDefaults 에 영구 저장 ----
        let cfg = WKWebViewConfiguration()
        let ucc = WKUserContentController()
        ucc.add(self, name: "overlay")
        let saved = defaults.dictionary(forKey: storeKey) as? [String: String] ?? [:]
        let json = (try? JSONSerialization.data(withJSONObject: saved)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let js = """
        (function(){
          try {
            var saved = \(json);
            for (var k in saved) { try { localStorage.setItem(k, saved[k]); } catch(e){} }
            var orig = Storage.prototype.setItem;
            Storage.prototype.setItem = function(k, v){ orig.call(this, k, v);
              try { window.webkit.messageHandlers.overlay.postMessage({type:'store', key:String(k), value:String(v)}); } catch(e){} };
          } catch(e) {}
        })();
        """
        ucc.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController = ucc
        cfg.websiteDataStore = .default()
        web = WKWebView(frame: rect, configuration: cfg)
        web.autoresizingMask = [.width, .height]
        web.setValue(false, forKey: "drawsBackground")
        panel.contentView = web

        if let root = webRoot() {
            var comps = URLComponents(url: root.appendingPathComponent("index.html"), resolvingAgainstBaseURL: false)!
            comps.query = "overlay"
            web.loadFileURL(comps.url!, allowingReadAccessTo: root)
        } else {
            web.loadHTMLString("<body style='color:#eee;background:#111;font:14px sans-serif;padding:20px'>index.html 을 찾을 수 없어요.<br>앱을 TFTHelper 폴더 안에 두세요.</body>", baseURL: nil)
        }

        updateTitle()
        panel.orderFrontRegardless()
        registerHotKeys()
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let body = m.body as? [String: Any], body["type"] as? String == "store",
              let k = body["key"] as? String, let v = body["value"] as? String else { return }
        var saved = defaults.dictionary(forKey: storeKey) as? [String: String] ?? [:]
        saved[k] = v
        defaults.set(saved, forKey: storeKey)
    }

    func updateTitle() {
        let pct = Int((panel.alphaValue * 100).rounded())
        panel.title = clickThrough
            ? "롤체 헬퍼 · 클릭 통과 중 (⌥⌘C 해제)"
            : "롤체 헬퍼 · \(pct)% · ⌥⌘T 숨김 ⌥⌘[ ] 투명도 ⌥⌘C 클릭통과"
    }

    // ---- 전역 단축키 (Carbon, 접근성 권한 불필요) ----
    func registerHotKeys() {
        var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let selfPtr = Unmanaged.passUnretained(self).toOpaque()
        InstallEventHandler(GetApplicationEventTarget(), { _, event, userData in
            var hk = EventHotKeyID()
            GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil,
                              MemoryLayout<EventHotKeyID>.size, nil, &hk)
            let me = Unmanaged<AppDelegate>.fromOpaque(userData!).takeUnretainedValue()
            DispatchQueue.main.async { me.handleHotKey(Int(hk.id)) }
            return noErr
        }, 1, &spec, selfPtr, nil)
        let mods = UInt32(cmdKey | optionKey)
        let keys: [(Int, Int)] = [(1, kVK_ANSI_T), (2, kVK_ANSI_LeftBracket), (3, kVK_ANSI_RightBracket), (4, kVK_ANSI_C)]
        for (id, code) in keys {
            var ref: EventHotKeyRef?
            let hid = EventHotKeyID(signature: OSType(0x5446_5448), id: UInt32(id)) // 'TFTH'
            RegisterEventHotKey(UInt32(code), mods, hid, GetApplicationEventTarget(), 0, &ref)
            hotKeys.append(ref)
        }
    }

    func handleHotKey(_ id: Int) {
        switch id {
        case 1:
            if panel.isVisible { panel.orderOut(nil) } else { panel.level = .screenSaver; panel.orderFrontRegardless() }
        case 2, 3:
            let next = min(1.0, max(0.25, panel.alphaValue + (id == 2 ? -0.1 : 0.1)))
            panel.alphaValue = next
            defaults.set(Double(next), forKey: "alpha")
        case 4:
            clickThrough.toggle()
            panel.ignoresMouseEvents = clickThrough
            if clickThrough && panel.alphaValue > 0.7 { panel.alphaValue = 0.6 }
            if !clickThrough { panel.alphaValue = CGFloat(defaults.object(forKey: "alpha") as? Double ?? 0.92) }
        default: break
        }
        updateTitle()
    }

    func windowWillClose(_ n: Notification) { NSApp.terminate(nil) }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)   // Dock 아이콘 없음
app.run()
