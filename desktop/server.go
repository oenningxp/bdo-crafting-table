package main

import (
	"embed"
	"encoding/json"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"strings"
	"time"
)

//go:embed all:site
var siteFS embed.FS

// newer reports whether version a is higher than b ("1.2.0" vs "1.1.3").
func newer(a, b string) bool {
	pa, pb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < 3; i++ {
		var x, y int
		if i < len(pa) {
			for _, c := range pa[i] {
				x = x*10 + int(c-'0')
			}
		}
		if i < len(pb) {
			for _, c := range pb[i] {
				y = y*10 + int(c-'0')
			}
		}
		if x != y {
			return x > y
		}
	}
	return false
}

func checkUpdate() map[string]string {
	c := http.Client{Timeout: 5 * time.Second}
	r, err := c.Get(server + "/app-version.json")
	if err != nil {
		return nil
	}
	defer r.Body.Close()
	var v map[string]string
	if json.NewDecoder(r.Body).Decode(&v) != nil || !newer(v["version"], version) {
		return nil
	}
	return v
}

func startLocalServer() (string, error) {
	sub, err := fs.Sub(siteFS, "site")
	if err != nil {
		return "", err
	}
	files := http.FileServer(http.FS(sub))
	target, _ := url.Parse(server)
	proxy := httputil.NewSingleHostReverseProxy(target)
	base := proxy.Director
	proxy.Director = func(r *http.Request) {
		base(r)
		r.Host = target.Host
		r.Header.Del("Origin")
		r.Header.Set("X-BDOCT-App", version)
	}
	// the session cookie comes back marked Secure; the local page is plain http, so drop that flag
	proxy.ModifyResponse = func(res *http.Response) error {
		if cs := res.Header.Values("Set-Cookie"); len(cs) > 0 {
			res.Header.Del("Set-Cookie")
			for _, c := range cs {
				res.Header.Add("Set-Cookie", strings.ReplaceAll(c, "; Secure", ""))
			}
		}
		return nil
	}
	proxy.ErrorHandler = func(w http.ResponseWriter, r *http.Request, err error) {
		w.Header().Set("content-type", "application/json")
		w.WriteHeader(http.StatusBadGateway)
		io.WriteString(w, `{"error":"No connection to the server — check your internet."}`)
	}
	mux := http.NewServeMux()
	mux.Handle("/api/", proxy)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		p := strings.TrimPrefix(r.URL.Path, "/")
		if p == "" || p == "index.html" {
			w.Header().Set("cache-control", "no-store")
			files.ServeHTTP(w, r)
			return
		}
		if _, err := fs.Stat(sub, p); err != nil { // single-page app: unknown paths get the page
			r.URL.Path = "/"
		}
		files.ServeHTTP(w, r)
	})
	ln, err := net.Listen("tcp", "127.0.0.1:47823") // fixed port keeps the saved login between runs
	if err != nil {
		ln, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			return "", err
		}
	}
	go http.Serve(ln, mux)
	return "http://" + ln.Addr().String() + "/", nil
}

