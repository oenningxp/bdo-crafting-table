//go:build windows

package main

// Custom window frame: the system title bar is removed and the page draws its own
// (drag area + minimize / maximize / close), like Discord-style apps.

import (
	"syscall"
	"unsafe"
)

var (
	dwmapi                 = syscall.NewLazyDLL("dwmapi.dll")
	procSetWindowLongPtr   = user32.NewProc("SetWindowLongPtrW")
	procCallWindowProc     = user32.NewProc("CallWindowProcW")
	procGetSystemMetrics   = user32.NewProc("GetSystemMetrics")
	procIsZoomed           = user32.NewProc("IsZoomed")
	procShowWindow         = user32.NewProc("ShowWindow")
	procPostMessage        = user32.NewProc("PostMessageW")
	procReleaseCapture     = user32.NewProc("ReleaseCapture")
	procSetWindowPos       = user32.NewProc("SetWindowPos")
	procDwmExtendFrame     = dwmapi.NewProc("DwmExtendFrameIntoClientArea")
	origWndProc            uintptr
)

const (
	wmNCCalcSize  = 0x0083
	wmNCActivate  = 0x0086
	wmNCLButtonDn = 0x00A1
	wmClose       = 0x0010
	htCaption     = 2
)

type rect struct{ L, T, R, B int32 }

func isMax(h uintptr) bool { r, _, _ := procIsZoomed.Call(h); return r != 0 }

func frameProc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case wmNCCalcSize:
		if wp != 0 {
			// whole window is client area; when maximized keep it inside the screen
			if isMax(h) {
				r := (*rect)(unsafe.Pointer(lp))
				fx, _, _ := procGetSystemMetrics.Call(32) // SM_CXFRAME
				fy, _, _ := procGetSystemMetrics.Call(33) // SM_CYFRAME
				pad, _, _ := procGetSystemMetrics.Call(92) // SM_CXPADDEDBORDER
				r.L += int32(fx + pad)
				r.R -= int32(fx + pad)
				r.T += int32(fy + pad)
				r.B -= int32(fy + pad)
			}
			return 0
		}
	case wmNCActivate:
		r, _, _ := procCallWindowProc.Call(origWndProc, h, msg, wp, ^uintptr(0)) // no frame repaint
		return r
	}
	r, _, _ := procCallWindowProc.Call(origWndProc, h, msg, wp, lp)
	return r
}

func customFrame(h uintptr) {
	gwlpWndProc := ^uintptr(3) // -4
	origWndProc, _, _ = procSetWindowLongPtr.Call(h, gwlpWndProc, syscall.NewCallback(frameProc))
	m := [4]int32{0, 0, 1, 0} // keeps the Windows shadow and rounded corners
	procDwmExtendFrame.Call(h, uintptr(unsafe.Pointer(&m)))
	// SWP_NOMOVE|SWP_NOSIZE|SWP_NOZORDER|SWP_FRAMECHANGED
	procSetWindowPos.Call(h, 0, 0, 0, 0, 0, 0x0002|0x0001|0x0004|0x0020)
}

// windowCmd is called from the page: drag, resize-<edge>, min, max, close, state.
func windowCmd(h uintptr, cmd string) bool {
	hit := map[string]uintptr{"resize-l": 10, "resize-r": 11, "resize-t": 12, "resize-tl": 13, "resize-tr": 14, "resize-b": 15, "resize-bl": 16, "resize-br": 17}
	switch {
	case cmd == "drag":
		procReleaseCapture.Call()
		procPostMessage.Call(h, wmNCLButtonDn, htCaption, 0)
	case hit[cmd] != 0:
		if !isMax(h) {
			procReleaseCapture.Call()
			procPostMessage.Call(h, wmNCLButtonDn, hit[cmd], 0)
		}
	case cmd == "min":
		procShowWindow.Call(h, 6) // SW_MINIMIZE
	case cmd == "max":
		if isMax(h) {
			procShowWindow.Call(h, 9) // SW_RESTORE
		} else {
			procShowWindow.Call(h, 3) // SW_MAXIMIZE
		}
	case cmd == "close":
		procPostMessage.Call(h, wmClose, 0, 0)
	}
	return isMax(h)
}
