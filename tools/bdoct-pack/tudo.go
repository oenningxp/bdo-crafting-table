package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// rawRules is everything the site has ever read out of the game, plus every small table, so that
// one run answers any later question. It also covers all the files "build" reads: if a patch
// changes a table's layout, the decoder gets fixed from this copy instead of from another run.
var rawRules = []string{
	"gamecommondata/binary/",
	"gamecommondata/waypoint_binary/mapdata_realexplore", // node positions and links
	"gamecommondata/regionclientdata.xml",                // NPC and monster placements
	"gamecommondata/regionclientdata_en_",
	"gamecommondata/regionclientdata_na_",
	"gamecommondata/<=3000000",
	"mapdata_real/spawnplacement/",
	"ui_texture/minimap/area/regionmap_new",
	"ui_data/ui_html/xml/", // recipe pages
	"ui_data/window/worldmap",
	"luacscript/x64/window/worldmap",
	// not used by the site, and big
	"-gamecommondata/waypoint/",
	"-waypoint_binary/mapdata_instancedungeon",
	"-gamecommondata/customization/",
	"-gamecommondata/char_navigation/",
	"-binary/itemenchantbackend",
	"-binary/cashproduct",
}

// exportAll is the one-click run: game data, raw tables, item icons and pictures, one zip each.
// A step that fails never stops the others.
func exportAll(extractor, data, out string) {
	game := findGame(*gameFlag)
	waitGameClosed()
	t0 := time.Now()
	fmt.Println("Pasta do jogo:", game)
	openLog(data)
	logf("bdoct-pack --tudo  %s  %s/%s\n", t0.Format("2006-01-02 15:04"), runtime.GOOS, runtime.GOARCH)
	must0(os.MkdirAll(out, 0o755))
	common := []string{"--game", game, "--out", data, "--lang", *langFlag, "--region", *regionFlag}
	run := func(cmd string, args ...string) []string { return append(append([]string{cmd}, common...), args...) }
	var falhas []string
	try := func(title string, args []string) bool {
		if tryStep(title, extractor, args...) {
			return true
		}
		falhas = append(falhas, title)
		return false
	}

	try("Versao do jogo", []string{"meta", "--game", game})
	// the raw copy goes first: with it in hand, everything else can be redone away from the game
	try("1/5 Tabelas do jogo", run("pack", append([]string{filepath.Join(out, "bdoct-tabelas.zip")}, rawRules...)...))
	copyFile(filepath.Join(game, "ads", "languagedata_"+*langFlag+".loc"), filepath.Join(out, "languagedata_"+*langFlag+".loc"))

	for _, f := range []string{"items.json", "recipes.json", "world.json", "zones.json", "npcs.json"} {
		_ = os.Remove(filepath.Join(data, f)) // never pack a previous run's data as if it were new
	}
	try("2/5 Itens, receitas, NPCs, nodes e zonas", run("build"))
	try("Lista de arquivos do jogo", run("list", filepath.Join(data, "all-files.txt")))

	pics := filepath.Join(data, "pics")
	_ = os.RemoveAll(pics)
	for _, q := range []string{"combine/etc/worldmapboss", "widget/minimap/icon/", "default/npcicon_", "npcnavigation/", "ui_icon/console_icon_npc", "new_ui_common_forlua/widget/worldmap"} {
		try("3/5 Imagens de bosses, NPCs e mapa ("+q+")", run("textures", q, pics))
	}
	icons := filepath.Join(data, "icons")
	_ = os.RemoveAll(icons)
	try("4/5 Icones de todos os itens (esse demora um pouco)", run("icons"))

	fmt.Println("\n>> 5/5 Empacotando")
	big := int64(1) << 40 // one zip per kind
	zipDir := func(prefix, root, inside string, maxFile, maxTotal int64) {
		var files []zipEntry
		var size int64
		filepath.Walk(root, func(p string, fi os.FileInfo, err error) error {
			if err != nil || fi.IsDir() || fi.Size() > maxFile || size > maxTotal {
				return nil
			}
			rel, _ := filepath.Rel(root, p)
			files = append(files, zipEntry{name: inside + filepath.ToSlash(rel), path: p})
			size += fi.Size()
			return nil
		})
		if len(files) == 0 {
			falhas = append(falhas, prefix+" (vazio)")
			return
		}
		zipOne(filepath.Join(out, prefix+".zip"), files, big)
	}
	zipDir("bdoct-icones", icons, "icons/", 2<<20, 600<<20)
	zipDir("bdoct-imagens", pics, "pics/", 4<<20, 300<<20)

	var js []zipEntry
	if fileExists(filepath.Join(data, "items.json")) && fileExists(filepath.Join(data, "recipes.json")) {
		js = append(js, zipEntry{name: "site-data.json", data: siteDataset(data).json})
	}
	entries, _ := os.ReadDir(data)
	for _, e := range entries {
		if n := strings.ToLower(e.Name()); !e.IsDir() && (strings.HasSuffix(n, ".json") || n == "all-files.txt") {
			js = append(js, zipEntry{name: "data/" + e.Name(), path: filepath.Join(data, e.Name())})
		}
	}
	resumo := map[string]any{
		"quando": t0.Format(time.RFC3339), "minutos": time.Since(t0).Minutes(), "jogo": game, "falhas": falhas,
	}
	info, _ := json.MarshalIndent(resumo, "", " ")
	js = append(js, zipEntry{name: "resumo.json", data: info})
	if logFile != nil {
		_ = logFile.Sync()
		js = append(js, zipEntry{name: "bdoct-log.txt", path: filepath.Join(data, "bdoct-log.txt")})
	}
	zipOne(filepath.Join(out, "bdoct-dados.zip"), js, big)
	must0(os.WriteFile(filepath.Join(out, "resumo.json"), info, 0o644))

	fmt.Printf("\nPRONTO em %.0f min. Os arquivos ficaram em:\n   %s\n", time.Since(t0).Minutes(), out)
	list, _ := os.ReadDir(out)
	for _, e := range list {
		if fi, err := e.Info(); err == nil && !e.IsDir() {
			fmt.Printf("   %-26s %7.1f MB\n", e.Name(), float64(fi.Size())/1e6)
		}
	}
	if len(falhas) > 0 {
		fmt.Println("\nAlgumas partes falharam (sem problema, o Claude resolve com o que veio):")
		for _, f := range falhas {
			fmt.Println("   -", f)
		}
	}
	fmt.Println("\nNao precisa enviar nada: avisa no chat que terminou.")
}

// waitGameClosed holds the run while the game is open: its files are being read and written by it.
func waitGameClosed() {
	if runtime.GOOS != "windows" {
		return
	}
	for range 200 {
		b, err := exec.Command("tasklist", "/FI", "IMAGENAME eq BlackDesert64.exe", "/NH").Output()
		if err != nil || !strings.Contains(strings.ToLower(string(b)), "blackdesert64.exe") {
			return
		}
		fmt.Print("\nO Black Desert esta aberto. Fecha o jogo e aperta Enter pra continuar… ")
		var line string
		fmt.Scanln(&line)
	}
}

func copyFile(from, to string) {
	in, err := os.Open(from)
	if err != nil {
		logf("copy %s: %v\n", from, err)
		return
	}
	defer in.Close()
	o, err := os.Create(to)
	if err != nil {
		logf("copy %s: %v\n", to, err)
		return
	}
	defer o.Close()
	if _, err := io.Copy(o, in); err != nil {
		logf("copy %s: %v\n", to, err)
	}
}

// zipOne writes one zip under a temporary name, so a run cut short never leaves a broken zip behind.
func zipOne(dest string, files []zipEntry, max int64) {
	dir, err := os.MkdirTemp(filepath.Dir(dest), ".tmp-")
	must0(err)
	defer os.RemoveAll(dir)
	writeZipsNamed(dir, "z", files, max)
	_ = os.Remove(dest)
	must0(os.Rename(filepath.Join(dir, "z-1.zip"), dest))
}
