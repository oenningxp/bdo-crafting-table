// BDO Crafting Table — Windows desktop app.
//
// The whole site (page, game data, icons, world map) is compiled into this .exe and
// served from a private local server, so it opens instantly and works offline.
// Only live things — accounts, suggestions, Central Market prices — go to the server.
// The page knows it is running inside the app through window.BDOCT_APP.
//go:build windows

package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

const (
	version = "1.2.0"
	title   = "BDO Crafting Table"
	server  = "https://bdo-crafting-table.8rc845p6gg.workers.dev"
)

var (
	user32  = syscall.NewLazyDLL("user32.dll")
	shell32 = syscall.NewLazyDLL("shell32.dll")
)

func wstr(s string) uintptr { p, _ := syscall.UTF16PtrFromString(s); return uintptr(unsafe.Pointer(p)) }

func messageBox(msg string) { user32.NewProc("MessageBoxW").Call(0, wstr(msg), wstr(title), 0x10) }

// openExternal opens a web link in the user's normal browser.
func openExternal(u string) {
	if !strings.HasPrefix(u, "https://") && !strings.HasPrefix(u, "http://") {
		return
	}
	shell32.NewProc("ShellExecuteW").Call(0, wstr("open"), wstr(u), 0, 0, 1)
}

func main() {
	addr, err := startLocalServer()
	if err != nil {
		messageBox("Could not start: " + err.Error())
		os.Exit(1)
	}
	data := filepath.Join(os.Getenv("LOCALAPPDATA"), "BDOCraftingTable")
	_ = os.MkdirAll(data, 0o755)
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		AutoFocus: true,
		DataPath:  data, // login, favourites and typed prices survive restarts
		WindowOptions: webview2.WindowOptions{
			Title: title, Width: 1600, Height: 950, IconId: 1, Center: true,
		},
	})
	if w == nil {
		messageBox("This app needs Microsoft Edge WebView2 Runtime (built into Windows 10/11).\nGet it free at https://go.microsoft.com/fwlink/p/?LinkId=2124703")
		os.Exit(1)
	}
	defer w.Destroy()
	hwnd := uintptr(w.Window())
	customFrame(hwnd)
	w.SetSize(1000, 640, webview2.HintMin)
	user32.NewProc("ShowWindow").Call(hwnd, 3) // maximized
	_ = w.Bind("bdoctWin", func(cmd string) bool { return windowCmd(hwnd, cmd) })

	info := map[string]any{"version": version, "platform": "windows", "server": server}
	if u := checkUpdate(); u != nil {
		info["update"] = u
	}
	js, _ := json.Marshal(info)
	w.Init(`window.BDOCT_APP=` + string(js) + `;window.BDOCT_APP.open=u=>window.bdoctOpen(u);window.BDOCT_APP.win=c=>window.bdoctWin(c);`)
	_ = w.Bind("bdoctOpen", func(u string) { openExternal(u) })
	w.Navigate(addr)
	w.Run()
}
