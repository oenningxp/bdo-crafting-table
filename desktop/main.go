// BDO Crafting Table — Windows desktop app.
// A native window (Microsoft Edge WebView2, built into Windows 10/11) that opens the
// website, so accounts, market prices and data updates work exactly like online.
package main

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"syscall"
	"time"

	webview2 "github.com/jchv/go-webview2"
)

const (
	siteURL = "https://bdo-crafting-table.8rc845p6gg.workers.dev/"
	title   = "BDO Crafting Table"
	version = "1.0.0"
)

var (
	user32         = syscall.NewLazyDLL("user32.dll")
	procShowWindow = user32.NewProc("ShowWindow")
)

func online() bool {
	c := http.Client{Timeout: 6 * time.Second}
	r, err := c.Head(siteURL)
	if err != nil {
		return false
	}
	r.Body.Close()
	return r.StatusCode < 500
}

const offlinePage = `<!doctype html><meta charset="utf-8"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#141517;color:#e8e1cf;font:16px Segoe UI,sans-serif">
<div style="text-align:center;max-width:420px"><h1 style="font:600 26px Georgia,serif;color:#d7b673;letter-spacing:.06em">BDO CRAFTING TABLE</h1>
<p>Can't reach the server. Check your internet connection.</p>
<button onclick="retry()" style="margin-top:12px;padding:10px 22px;background:#2a251c;color:#f1d79a;border:1px solid #d7b673;border-radius:3px;font-size:15px;cursor:pointer">Try again</button>
<p style="color:#8d887c;font-size:13px;margin-top:24px">v` + version + `</p></div></body>`

func main() {
	data := filepath.Join(os.Getenv("LOCALAPPDATA"), "BDOCraftingTable")
	_ = os.MkdirAll(data, 0o755)
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  data, // keeps login, favourites and prices between runs
		WindowOptions: webview2.WindowOptions{
			Title: title, Width: 1600, Height: 950, IconId: 1, Center: true,
		},
	})
	if w == nil {
		msg := "This app needs Microsoft Edge WebView2 Runtime.\nGet it free at https://go.microsoft.com/fwlink/p/?LinkId=2124703"
		t, _ := syscall.UTF16PtrFromString(title)
		m, _ := syscall.UTF16PtrFromString(msg)
		user32.NewProc("MessageBoxW").Call(0, uintptr(unsafe_ptr(m)), uintptr(unsafe_ptr(t)), 0x10)
		os.Exit(1)
	}
	defer w.Destroy()
	procShowWindow.Call(uintptr(w.Window()), 3) // SW_MAXIMIZE
	_ = w.Bind("retry", func() {
		go func() {
			if online() {
				w.Dispatch(func() { w.Navigate(siteURL) })
			}
		}()
	})
	if online() {
		w.Navigate(siteURL)
	} else {
		w.SetHtml(offlinePage)
	}
	fmt.Println(title, version)
	w.Run()
}
