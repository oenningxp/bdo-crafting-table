// bdoct-pack: runs bdo-data-extractor on your own Black Desert install and packs
// only what BDO Crafting Table needs (recipes, crafting items, node products,
// item icons and a few zoom levels of the world map) into small zip files.
//
// Usage (Windows): put bdoct-pack.exe next to bdo-data-extractor.exe and double-click it.
// Optional flags: --game "D:\Games\Black Desert" --skip-extract --max-zip-mb 24
package main

import (
	"archive/zip"
	"bufio"
	_ "embed"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

var (
	gameFlag             = flag.String("game", "", "Black Desert install folder (the one that contains the Paz folder)")
	dataFlag             = flag.String("data", "data", "extractor output folder")
	outFlag              = flag.String("out", "bdoct-upload", "folder for the zip files to upload")
	skipFlag             = flag.Bool("skip-extract", false, "skip running the extractor (reuse an existing data folder)")
	maxZipMB             = flag.Int("max-zip-mb", 24, "maximum size of each zip file in MB")
	mapBudget            = flag.Int("map-mb", 40, "maximum total size of world map tiles in MB")
	langFlag             = flag.String("lang", "en", "language")
	regionFlag           = flag.String("region", "na", "service region")
	fullFlag             = flag.Bool("full", false, "decode icons and the world map again even if they exist")
	classFlag            = flag.Bool("classes", false, "only export the class symbol pictures")
	fishFlag             = flag.Bool("fishzones", false, "only export the tables and maps behind fishing zones")
	exploreFlag          = flag.Bool("explore", false, "export world map icons, the game text and the file list")
	extractFlag          = flag.String("extract", "", "copy every game file whose path contains one of these comma-separated fragments, as is")
	zonesFlag            = flag.Bool("grindzones", false, "export the world map monster-zone pictures (and the list of every UI texture)")
	modelFlag            = flag.Bool("model", false, "copy the game files (3D models, textures, animations) whose path contains one of --terms")
	allFlag              = flag.Bool("tudo", false, "one run for everything: data, raw tables, every item icon and pictures")
	termsFlag            = flag.String("terms", "darkspirit,blackspirit,black_spirit,dark_spirit", "comma-separated path fragments for --model")
	reuseIcons, reuseMap bool
)

//go:embed extra-items.txt
var extraItems string

//go:embed vendor-icons.txt
var vendorIcons string

func main() {
	flag.Parse()
	defer pause()
	fmt.Println("BDO Crafting Table — data packer")
	fmt.Println("=================================")

	exeDir := filepath.Dir(must(os.Executable()))
	extractor := filepath.Join(exeDir, "bdo-data-extractor.exe")
	if _, err := os.Stat(extractor); err != nil {
		extractor = filepath.Join(exeDir, "bdo-data-extractor")
	}
	data := abs(exeDir, *dataFlag)
	out := abs(exeDir, *outFlag)

	if *allFlag {
		exportAll(extractor, data, out)
		return
	}
	if *modelFlag {
		exportModels(extractor, data, out)
		return
	}
	if *zonesFlag {
		exportZonePictures(extractor, data, out)
		return
	}
	if *extractFlag != "" {
		exportRaw(extractor, data, out)
		return
	}

	if *exploreFlag {
		game := findGame(*gameFlag)
		fmt.Println("Game folder:", game)
		openLog(data)
		common := []string{"--game", game, "--out", data, "--lang", *langFlag, "--region", *regionFlag}
		tex := filepath.Join(data, "maptex")
		_ = os.RemoveAll(tex)
		// the world map widget folder holds the node, town and house icons
		tryStep("World map icons", extractor, append(append([]string{"textures"}, common...), "new_ui_common_forlua/widget/worldmap", tex)...)
		var files []zipEntry
		var size int64
		filepath.Walk(tex, func(p string, fi os.FileInfo, err error) error {
			if err != nil || fi.IsDir() || fi.Size() > 2<<20 || size > 200<<20 {
				return nil
			}
			rel, _ := filepath.Rel(tex, p)
			files = append(files, zipEntry{name: "maptex/" + filepath.ToSlash(rel), path: p})
			size += fi.Size()
			return nil
		})
		for _, j := range []string{"bdoct-log.txt"} {
			if p := filepath.Join(data, j); fileExists(p) {
				files = append(files, zipEntry{name: j, path: p})
			}
		}
		fmt.Printf("\n%d files. Packing…\n", len(files))
		os.RemoveAll(out)
		must0(os.MkdirAll(out, 0o755))
		writeZipsNamed(out, "bdoct-explore", files, int64(*maxZipMB)<<20)
		fmt.Println("\nDone! Upload every file inside this folder to the chat:")
		fmt.Println("  ", out)
		return
	}

	if *fishFlag {
		game := findGame(*gameFlag)
		fmt.Println("Game folder:", game)
		openLog(data)
		dir := filepath.Join(data, "fishraw")
		_ = os.RemoveAll(dir)
		for _, q := range []string{"fish", "regioninfo", "region_info", "regionclient", "regionmap", "minimap/area"} {
			tryStep("Copying game files with \""+q+"\" in the path", extractor, "extract", "--game", game, "--out", data, q, dir)
		}
		keep := map[string]bool{".dbss": true, ".bss": true, ".xml": true, ".bin": true, ".bmp": true, ".rid": true, ".bkd": true, ".dat": true, ".txt": true, ".json": true, ".csv": true, ".png": true}
		var files []zipEntry
		var list strings.Builder
		var size int64
		filepath.Walk(dir, func(p string, fi os.FileInfo, err error) error {
			if err != nil || fi.IsDir() {
				return nil
			}
			rel, _ := filepath.Rel(dir, p)
			rel = filepath.ToSlash(rel)
			fmt.Fprintf(&list, "%d\t%s\n", fi.Size(), rel)
			low := strings.ToLower(rel)
			ext := filepath.Ext(low)
			// only game tables and the minimap region maps (models, sounds and effects are not needed)
			if !strings.HasPrefix(low, "gamecommondata/") && !strings.HasPrefix(low, "ui_texture/minimap/area/") {
				return nil
			}
			if keep[ext] {
				if fi.Size() < 64<<20 {
					files = append(files, zipEntry{name: "fishraw/" + rel, path: p})
					size += fi.Size()
				}
			}
			return nil
		})
		files = append(files, zipEntry{name: "fishraw-files.txt", data: []byte(list.String())})
		// region names, sea flags and the world->map transform from the last full run
		for _, j := range []string{"world.json", "zones.json", "worldmap.json", "fishingspots.json"} {
			if p := filepath.Join(data, j); fileExists(p) {
				files = append(files, zipEntry{name: "out/" + j, path: p})
			}
		}
		if rm := filepath.Join(data, "regionmaps"); fileExists(rm) {
			filepath.Walk(rm, func(p string, fi os.FileInfo, err error) error {
				if err == nil && !fi.IsDir() && strings.HasPrefix(fi.Name(), "regionmap_new") {
					files = append(files, zipEntry{name: "out/regionmaps/" + fi.Name(), path: p})
				}
				return nil
			})
		}
		if lp := filepath.Join(data, "bdoct-log.txt"); fileExists(lp) {
			files = append(files, zipEntry{name: "bdoct-log.txt", path: lp})
		}
		fmt.Printf("\n%d files (%d MB). Packing…\n", len(files), size>>20)
		os.RemoveAll(out)
		must0(os.MkdirAll(out, 0o755))
		writeZipsNamed(out, "bdoct-fish", files, int64(*maxZipMB)<<20)
		fmt.Println("\nDone! Upload every file inside this folder to the chat:")
		fmt.Println("  ", out)
		return
	}

	if *classFlag {
		game := findGame(*gameFlag)
		fmt.Println("Game folder:", game)
		openLog(data)
		dir := filepath.Join(data, "classtex")
		_ = os.RemoveAll(dir)
		common := []string{"--game", game, "--out", data, "--lang", *langFlag, "--region", *regionFlag}
		for _, q := range []string{"class", "symbol"} {
			tryStep("Exporting pictures with \""+q+"\" in the name", extractor, append(append([]string{"textures"}, common...), q, dir)...)
		}
		var files []zipEntry
		filepath.Walk(dir, func(p string, fi os.FileInfo, err error) error {
			if err == nil && !fi.IsDir() {
				rel, _ := filepath.Rel(dir, p)
				files = append(files, zipEntry{name: "classtex/" + filepath.ToSlash(rel), path: p})
			}
			return nil
		})
		if lp := filepath.Join(data, "bdoct-log.txt"); fileExists(lp) {
			files = append(files, zipEntry{name: "bdoct-log.txt", path: lp})
		}
		fmt.Printf("\n%d pictures found. Packing…\n", len(files))
		os.RemoveAll(out)
		must0(os.MkdirAll(out, 0o755))
		writeZipsNamed(out, "bdoct-classes", files, int64(*maxZipMB)<<20)
		fmt.Println("\nDone! Upload every file inside this folder to the chat:")
		fmt.Println("  ", out)
		return
	}

	if !*skipFlag {
		game := findGame(*gameFlag)
		fmt.Println("Game folder:", game)
		common := []string{"--game", game, "--out", data, "--lang", *langFlag, "--region", *regionFlag}
		openLog(data)
		step("1/3 Reading items, recipes and nodes (build)", extractor, append([]string{"build"}, common...)...)
		// raw worker-production tables, so the site author can fix their decoder
		raw := filepath.Join(data, "raw")
		_ = os.RemoveAll(raw)
		// itemenchant / enchantstaticstatus: AP and DP of every gear piece at every enhancement level (profile → Gear)
		for _, t := range []string{"itemsubgroup", "plantzone", "plantexchangegroup", "itemenchant", "enchantstaticstatus"} {
			tryStep("Copying raw table "+t, extractor, "extract", "--game", game, "--out", data, t, raw)
		}
		// world boss pictures for the Boss Timer (tab and map)
		bt := filepath.Join(data, "bosstex")
		_ = os.RemoveAll(bt)
		tryStep("Boss pictures", extractor, append(append([]string{"textures"}, common...), "boss", bt)...)
		// icons and map rarely change: reuse them when this folder already has them
		if fileExists(filepath.Join(data, "icons")) && !*fullFlag {
			fmt.Println("\n>> 2/3 Item icons already here — skipping (use --full to redo)")
			reuseIcons = true
		} else {
			tryStep("2/3 Decoding item icons (this one takes a while)", extractor, append([]string{"icons"}, common...)...)
		}
		if fileExists(filepath.Join(data, "worldmap-files", "world", "meta.json")) && !*fullFlag {
			fmt.Println("\n>> 3/3 World map already here — skipping (use --full to redo)")
			reuseMap = true
		} else {
			// flags must come before the positional output folder
			tryStep("3/3 Decoding the world map", extractor, append(append([]string{"worldmap-files"}, common...), filepath.Join(data, "worldmap-files"))...)
		}
	}

	fmt.Println("\nPacking what the site needs…")
	pack(data, out)
	fmt.Println("\nDone! Upload every file inside this folder to the chat:")
	fmt.Println("  ", out)
}

// ---------------------------------------------------------------- extractor

func findGame(flagVal string) string {
	cands := []string{flagVal,
		`C:\Program Files (x86)\Steam\steamapps\common\Black Desert Online`,
		`C:\Program Files\Steam\steamapps\common\Black Desert Online`,
		`D:\SteamLibrary\steamapps\common\Black Desert Online`,
		`E:\SteamLibrary\steamapps\common\Black Desert Online`,
		`C:\Pearlabyss\BlackDesert`, `C:\Program Files (x86)\Pearlabyss\BlackDesert`,
		`D:\Pearlabyss\BlackDesert`, `C:\Program Files (x86)\Black Desert Online`,
		`C:\Program Files\Black Desert Online`}
	for _, c := range cands {
		if c != "" && isGame(c) {
			return c
		}
	}
	in := bufio.NewReader(os.Stdin)
	for {
		fmt.Println("\nCouldn't find Black Desert automatically.")
		fmt.Print("Paste the game folder (the one that has the \"Paz\" folder inside) and press Enter:\n> ")
		line, _ := in.ReadString('\n')
		line = strings.Trim(strings.TrimSpace(line), `"`)
		if isGame(line) {
			return line
		}
		fmt.Println("That folder has no \"Paz\" folder inside. Try again.")
	}
}

func isGame(dir string) bool {
	st, err := os.Stat(filepath.Join(dir, "Paz"))
	return err == nil && st.IsDir()
}

func step(title, exe string, args ...string) {
	fmt.Println("\n>>", title)
	cmd := exec.Command(exe, args...)
	logf("\n>> %s\n", title)
	cmd.Stdout, cmd.Stderr = outW(), outW()
	if err := cmd.Run(); err != nil {
		fail("the extractor failed: %v", err)
	}
}

var logFile *os.File

func openLog(data string) {
	_ = os.MkdirAll(data, 0o755)
	f, err := os.Create(filepath.Join(data, "bdoct-log.txt"))
	if err == nil {
		logFile = f
	}
}

func outW() io.Writer {
	if logFile == nil {
		return os.Stdout
	}
	return io.MultiWriter(os.Stdout, logFile)
}

func logf(format string, a ...any) {
	if logFile != nil {
		fmt.Fprintf(logFile, format, a...)
	}
}

// tryStep runs an optional step; on failure it warns and carries on.
func tryStep(title, exe string, args ...string) bool {
	fmt.Println("\n>>", title)
	cmd := exec.Command(exe, args...)
	logf("\n>> %s\n", title)
	cmd.Stdout, cmd.Stderr = outW(), outW()
	if err := cmd.Run(); err != nil {
		msg := fmt.Sprintf("WARNING: this step failed (%v) — continuing without it (the log goes in the zip).\n", err)
		fmt.Print(msg)
		logf("%s", msg)
		return false
	}
	return true
}

// ---------------------------------------------------------------- packing

var itemURN = regexp.MustCompile(`^urn::item(?::[a-z_]+)?:(\d+)$`)
var anyURNID = regexp.MustCompile(`:(\d+)$`)

func itemID(v any) (int, bool) {
	s, ok := v.(string)
	if !ok {
		return 0, false
	}
	m := itemURN.FindStringSubmatch(s)
	if m == nil {
		return 0, false
	}
	n, _ := strconv.Atoi(m[1])
	return n, true
}

// collect every item URN found anywhere inside v
func walkItems(v any, f func(int)) {
	switch t := v.(type) {
	case string:
		if id, ok := itemID(t); ok {
			f(id)
		}
	case []any:
		for _, x := range t {
			walkItems(x, f)
		}
	case map[string]any:
		for _, x := range t {
			walkItems(x, f)
		}
	}
}

func refList(v any) []string {
	var out []string
	switch t := v.(type) {
	case []any:
		for _, x := range t {
			if s, ok := x.(string); ok {
				out = append(out, s)
			}
		}
	case map[string]any:
		return refList(t["urns"])
	case string:
		out = append(out, t)
	}
	return out
}

func idOf(s string) int {
	m := anyURNID.FindStringSubmatch(s)
	if m == nil {
		return 0
	}
	n, _ := strconv.Atoi(m[1])
	return n
}

type packItem struct {
	ID       int      `json:"id"`
	Name     string   `json:"n"`
	Grade    any      `json:"g,omitempty"`
	Cat      string   `json:"c,omitempty"`
	Market   string   `json:"mc,omitempty"`
	MarketS  string   `json:"ms,omitempty"`
	Desc     string   `json:"d,omitempty"`
	Gathered []string `json:"gf,omitempty"`
	Nodes    []int    `json:"gn,omitempty"`
	Vendors  int      `json:"v,omitempty"`
	BuyPrice float64  `json:"bp,omitempty"`
	Icon     bool     `json:"ic,omitempty"`
	iconPath string
	fish     bool
}
type packRecipe struct {
	Out     int      `json:"o"`
	Type    string   `json:"t"`
	Station string   `json:"s,omitempty"`
	In      [][2]int `json:"i"`
	Byprod  int      `json:"bp,omitempty"`
}
type packNode struct {
	Key      int     `json:"k"`
	Name     string  `json:"n"`
	Kind     any     `json:"kind,omitempty"`
	Main     bool    `json:"main,omitempty"`
	X        float64 `json:"x"`
	Z        float64 `json:"z"`
	Products []int   `json:"p,omitempty"`
	Links    []int   `json:"l,omitempty"`
	CP       float64 `json:"cp,omitempty"`
}

// siteInfo is site-data.json plus what the zips need to know about its items.
type siteInfo struct {
	json    []byte
	items   []packItem
	enhBase map[int]bool // items that recipes use as enhanced gear (+N)
	extra   map[int]bool
	gear    map[int]bool // every weapon, armor piece, accessory, artifact and alchemy stone, for the profile gear board
	mapMeta any
	mapRoot string
}

func siteDataset(data string) siteInfo {
	var items []map[string]any
	var recipes []map[string]any
	readJSON(filepath.Join(data, "items.json"), &items)
	readJSON(filepath.Join(data, "recipes.json"), &recipes)
	var world map[string]any
	readJSONOptional(filepath.Join(data, "world.json"), &world)

	want := map[int]bool{}
	extra := map[int]bool{}
	// grind-spot drops have no recipe but the site shows them with name and icon
	for _, l := range strings.Split(extraItems, "\n") {
		if id, err := strconv.Atoi(strings.TrimSpace(l)); err == nil {
			want[id], extra[id] = true, true
		}
	}
	enhBase := map[int]bool{}
	var outRecipes []packRecipe
	for _, r := range recipes {
		o, ok := itemID(r["output"])
		if !ok {
			continue
		}
		pr := packRecipe{Out: o, Type: str(r["type"]), Station: str(r["station"])}
		if bp, ok := itemID(r["byproductOf"]); ok {
			pr.Byprod = bp
		}
		if ins, ok := r["inputs"].([]any); ok {
			for _, x := range ins {
				m, _ := x.(map[string]any)
				id, ok := itemID(m["item"])
				if !ok {
					continue
				}
				c := int(num(m["count"]))
				if c == 0 {
					c = 1
				}
				pr.In = append(pr.In, [2]int{id, c})
				// enhanced gear keeps its level in the top byte of the id; the item itself is the low part
				want[id&0xFFFFFF] = true
				if id > 0xFFFFFF {
					enhBase[id&0xFFFFFF] = true
				}
			}
		}
		want[o] = true
		outRecipes = append(outRecipes, pr)
	}

	var outNodes []packNode
	if nodes, ok := world["nodes"].([]any); ok {
		for _, x := range nodes {
			m, _ := x.(map[string]any)
			n := packNode{Key: int(num(m["key"])), Name: str(m["name"]), Kind: m["kind"], CP: num(m["contribution"])}
			n.Main, _ = m["main"].(bool)
			if p, ok := m["position"].([]any); ok && len(p) == 3 {
				n.X, n.Z = num(p[0]), num(p[2])
			}
			walkItems(m["products"], func(id int) { n.Products = append(n.Products, id); want[id] = true })
			for _, l := range refList(m["links"]) {
				if k := idOf(l); k != 0 {
					n.Links = append(n.Links, k)
				}
			}
			outNodes = append(outNodes, n)
		}
	}

	iconDir := filepath.Join(data, "icons")
	gear := map[int]bool{}
	var outItems []packItem
	for _, it := range items {
		id := int(num(it["id"]))
		isFish := str(it["category"]) == "Fish"
		if isGear(it) {
			gear[id] = true
		}
		if !want[id] && !isFish && !gear[id] {
			continue
		}
		pi := packItem{fish: isFish, ID: id, Name: str(it["name"]), Grade: it["grade"], Cat: str(it["category"]), Market: str(it["marketCategory"]), MarketS: str(it["marketSubCategory"]), BuyPrice: num(it["buyPrice"])}
		if d := str(it["description"]); len(d) < 6000 {
			pi.Desc = d
		}
		if gf, ok := it["gatheredFrom"].([]any); ok {
			for _, g := range gf {
				pi.Gathered = append(pi.Gathered, str(g))
			}
		}
		for _, n := range refList(it["gatherNodes"]) {
			if k := idOf(n); k != 0 {
				pi.Nodes = append(pi.Nodes, k)
			}
		}
		pi.Vendors = len(refList(it["vendors"]))
		// the extractor names icons after the game texture path, not the item id
		if raw := str(it["icon"]); raw != "" {
			rel := strings.TrimSuffix(strings.ToLower(strings.ReplaceAll(raw, "\\", "/")), ".dds") + ".webp"
			p := filepath.Join(iconDir, filepath.FromSlash(rel))
			if _, err := os.Stat(p); err == nil {
				pi.Icon, pi.iconPath = true, p
			}
		}
		if !pi.Icon {
			if p := filepath.Join(iconDir, fmt.Sprintf("%d.webp", id)); fileExists(p) {
				pi.Icon, pi.iconPath = true, p
			}
		}
		outItems = append(outItems, pi)
	}
	sort.Slice(outItems, func(a, b int) bool { return outItems[a].ID < outItems[b].ID })
	fmt.Printf("  %d recipes, %d crafting items, %d nodes\n", len(outRecipes), len(outItems), len(outNodes))

	var wm any
	readJSONOptional(filepath.Join(data, "worldmap.json"), &wm)
	var mapMeta any
	mapRoot := filepath.Join(data, "worldmap-files", "world")
	readJSONOptional(filepath.Join(mapRoot, "meta.json"), &mapMeta)

	site := map[string]any{"version": 1, "items": outItems, "recipes": outRecipes, "nodes": outNodes, "worldmap": wm, "mapMeta": mapMeta}
	siteJSON, _ := json.Marshal(site)
	return siteInfo{siteJSON, outItems, enhBase, extra, gear, mapMeta, mapRoot}
}

func pack(data, out string) {
	si := siteDataset(data)
	siteJSON, outItems, enhBase, extra, gear, mapMeta, mapRoot := si.json, si.items, si.enhBase, si.extra, si.gear, si.mapMeta, si.mapRoot

	// files to zip: name inside zip -> source path (or bytes)
	var files []zipEntry
	files = append(files, zipEntry{name: "site-data.json", data: siteJSON})
	if logFile != nil {
		_ = logFile.Sync()
	}
	if _, err := os.Stat(filepath.Join(data, "bdoct-log.txt")); err == nil {
		files = append(files, zipEntry{name: "bdoct-log.txt", path: filepath.Join(data, "bdoct-log.txt")})
	}
	for _, it := range outItems {
		if it.Icon && (!reuseIcons || it.fish || enhBase[it.ID] || extra[it.ID] || gear[it.ID]) {
			files = append(files, zipEntry{name: fmt.Sprintf("icons/%d.webp", it.ID), path: it.iconPath})
		}
	}
	// world map: whole zoom levels from 0 upward while they fit in the budget
	rawDir := filepath.Join(data, "raw")
	_ = filepath.Walk(rawDir, func(p string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() && info.Size() < 80<<20 {
			rel, _ := filepath.Rel(rawDir, p)
			files = append(files, zipEntry{name: "raw/" + filepath.ToSlash(rel), path: p})
		}
		return nil
	})
	bossDir := filepath.Join(data, "bosstex")
	var bossSize int64
	_ = filepath.Walk(bossDir, func(p string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() && info.Size() < 4<<20 && bossSize < 60<<20 {
			rel, _ := filepath.Rel(bossDir, p)
			files = append(files, zipEntry{name: "bosstex/" + filepath.ToSlash(rel), path: p})
			bossSize += info.Size()
		}
		return nil
	})
	if mapMeta != nil && !reuseMap {
		files = append(files, zipEntry{name: "map/world/meta.json", path: filepath.Join(mapRoot, "meta.json")})
		budget := int64(*mapBudget) << 20
		var used int64
		for z := 0; ; z++ {
			zdir := filepath.Join(mapRoot, strconv.Itoa(z))
			if _, err := os.Stat(zdir); err != nil {
				break
			}
			var level []zipEntry
			var size int64
			filepath.Walk(zdir, func(p string, fi os.FileInfo, err error) error {
				if err == nil && !fi.IsDir() {
					rel, _ := filepath.Rel(mapRoot, p)
					level = append(level, zipEntry{name: "map/world/" + filepath.ToSlash(rel), path: p})
					size += fi.Size()
				}
				return nil
			})
			if used+size > budget {
				fmt.Printf("  map: stopping at zoom %d (next level is %.1f MB)\n", z-1, float64(size)/1e6)
				break
			}
			used += size
			files = append(files, level...)
			fmt.Printf("  map: zoom %d — %d tiles, %.1f MB\n", z, len(level), float64(size)/1e6)
		}
	}

	os.RemoveAll(out)
	must0(os.MkdirAll(out, 0o755))
	writeZips(out, files, int64(*maxZipMB)<<20)
}

type zipEntry struct {
	name string
	path string
	data []byte
}

func (e zipEntry) size() int64 {
	if e.data != nil {
		return int64(len(e.data))
	}
	fi, err := os.Stat(e.path)
	if err != nil {
		return 0
	}
	return fi.Size()
}

func writeZips(out string, files []zipEntry, max int64) {
	writeZipsNamed(out, "bdoct-pack", files, max)
}

func writeZipsNamed(out, prefix string, files []zipEntry, max int64) {
	part, used := 0, int64(0)
	var zf *os.File
	var zw *zip.Writer
	open := func() {
		part++
		zf = must(os.Create(filepath.Join(out, fmt.Sprintf("%s-%d.zip", prefix, part))))
		zw = zip.NewWriter(zf)
		used = 0
	}
	closeZ := func() {
		if zw != nil {
			must0(zw.Close())
			must0(zf.Close())
		}
	}
	open()
	for _, f := range files {
		s := f.size()
		if used > 0 && used+s > max {
			closeZ()
			open()
		}
		method := zip.Store // pictures are already compressed
		if ext := strings.ToLower(filepath.Ext(f.name)); ext == ".json" || ext == ".txt" || ext == ".bss" || ext == ".dbss" || ext == ".xml" || ext == ".bkd" {
			method = zip.Deflate
		}
		w := must(zw.CreateHeader(&zip.FileHeader{Name: f.name, Method: method}))
		if f.data != nil {
			_, err := w.Write(f.data)
			must0(err)
		} else {
			src, err := os.Open(f.path)
			if err != nil {
				continue
			}
			_, err = io.Copy(w, src)
			src.Close()
			must0(err)
		}
		used += s
	}
	closeZ()
	if *allFlag {
		return // --tudo prints its own summary
	}
	entries, _ := os.ReadDir(out)
	for _, e := range entries {
		fi, _ := e.Info()
		fmt.Printf("  %s  (%.1f MB)\n", e.Name(), float64(fi.Size())/1e6)
	}
}

// ---------------------------------------------------------------- helpers

func readJSON(p string, v any) {
	b, err := os.ReadFile(p)
	if err != nil {
		fail("can't read %s: %v", p, err)
	}
	if err := json.Unmarshal(b, v); err != nil {
		fail("can't parse %s: %v", p, err)
	}
}
func readJSONOptional(p string, v any) {
	if b, err := os.ReadFile(p); err == nil {
		json.Unmarshal(b, v)
	}
}
func str(v any) string { s, _ := v.(string); return s }
func num(v any) float64 {
	switch t := v.(type) {
	case float64:
		return t
	case string:
		f, _ := strconv.ParseFloat(t, 64)
		return f
	}
	return 0
}
func abs(base, p string) string {
	if filepath.IsAbs(p) {
		return p
	}
	return filepath.Join(base, p)
}
func must[T any](v T, err error) T {
	if err != nil {
		fail("%v", err)
	}
	return v
}
func must0(err error) {
	if err != nil {
		fail("%v", err)
	}
}
func fileExists(p string) bool {
	_, err := os.Stat(p)
	return err == nil
}

func fail(f string, a ...any) {
	fmt.Printf("\nERROR: "+f+"\n", a...)
	pause()
	os.Exit(1)
}
func pause() {
	if *allFlag {
		fmt.Print("\nAperta Enter pra fechar… ")
	} else {
		fmt.Print("\nPress Enter to close…")
	}
	bufio.NewReader(os.Stdin).ReadString('\n')
}

// ---------------------------------------------------------------- --model

// exportModels copies every game file whose path contains one of --terms into
// <data>/model-raw (same folder layout as inside the game archives), skips audio,
// and writes a file list plus zips of everything else to <out>.
func exportModels(extractor, data, out string) {
	game := findGame(*gameFlag)
	fmt.Println("Game folder:", game)
	openLog(data)
	raw := filepath.Join(data, "model-raw")
	_ = os.RemoveAll(raw)
	_ = os.MkdirAll(data, 0o755)
	all := filepath.Join(data, "all-files.txt")
	tryStep("Listing every file in the game archives", extractor, "list", "--game", game, all)
	for _, t := range strings.Split(*termsFlag, ",") {
		t = strings.TrimSpace(t)
		if t != "" {
			tryStep("Copying game files with \""+t+"\" in the path", extractor, "extract", "--game", game, "--out", data, t, raw)
		}
	}
	audio := map[string]bool{".wem": true, ".bnk": true, ".wav": true, ".ogg": true, ".mp3": true}
	var files []zipEntry
	var list strings.Builder
	byExt := map[string]int{}
	filepath.Walk(raw, func(p string, fi os.FileInfo, err error) error {
		if err != nil || fi.IsDir() {
			return nil
		}
		rel, _ := filepath.Rel(raw, p)
		rel = filepath.ToSlash(rel)
		ext := strings.ToLower(filepath.Ext(rel))
		byExt[ext]++
		fmt.Fprintf(&list, "%d\t%s\n", fi.Size(), rel)
		if !audio[ext] {
			files = append(files, zipEntry{name: "model-raw/" + rel, path: p})
		}
		return nil
	})
	exts := make([]string, 0, len(byExt))
	for e := range byExt {
		exts = append(exts, e)
	}
	sort.Strings(exts)
	fmt.Println("\nFound by type:")
	for _, e := range exts {
		fmt.Printf("  %-10s %d\n", e, byExt[e])
	}
	files = append(files, zipEntry{name: "model-files.txt", data: []byte(list.String())})
	// every 3D model / skeleton / animation path in the game, to find other names
	if f, err := os.Open(all); err == nil {
		var models strings.Builder
		sc := bufio.NewScanner(f)
		sc.Buffer(make([]byte, 1<<20), 1<<20)
		for sc.Scan() {
			l := strings.ToLower(sc.Text())
			if strings.HasSuffix(l, ".pac") || strings.HasSuffix(l, ".pab") || strings.HasSuffix(l, ".paa") {
				models.WriteString(sc.Text() + "\n")
			}
		}
		f.Close()
		files = append(files, zipEntry{name: "all-models.txt", data: []byte(models.String())})
	}
	if lp := filepath.Join(data, "bdoct-log.txt"); fileExists(lp) {
		files = append(files, zipEntry{name: "bdoct-log.txt", path: lp})
	}
	os.RemoveAll(out)
	must0(os.MkdirAll(out, 0o755))
	writeZipsNamed(out, "bdo-model", files, int64(*maxZipMB)<<20)
	fmt.Println("\nDone!")
	fmt.Println("  Raw files (same folders as in the game):", raw)
	fmt.Println("  Zips + file list:", out)
}

// ---------------------------------------------------------------- --grindzones

// exportZonePictures exports the world map's monster-zone pictures (ui_texture/combine/etc/worldmapboss)
// and the tables and UI scripts that may link each picture to its zone.
func exportZonePictures(extractor, data, out string) {
	game := findGame(*gameFlag)
	fmt.Println("Game folder:", game)
	openLog(data)
	_ = os.MkdirAll(data, 0o755)
	tex := filepath.Join(data, "zonetex")
	raw := filepath.Join(data, "zoneraw")
	_ = os.RemoveAll(tex)
	_ = os.RemoveAll(raw)
	common := []string{"--game", game, "--out", data, "--lang", *langFlag, "--region", *regionFlag}
	// the monster pictures the world map shows over each monster zone
	tryStep("World map monster pictures", extractor, append(append([]string{"textures"}, common...), "combine/etc/worldmapboss", tex)...)
	// NPC icons used on the minimap (vendor types)
	for _, q := range []string{"widget/minimap/icon/", "default/npcicon_", "npcnavigation/", "ui_icon/console_icon_npc"} {
		tryStep("NPC icons ("+q+")", extractor, append(append([]string{"textures"}, common...), q, tex)...)
	}
	// every small game table (≤3 MB each, ~70 MB) and the world map UI, so later features
	// can be built from this one run instead of asking for another extraction
	os.Setenv("BDOCT_MAXSIZE", "3000000")
	for _, q := range []string{"gamecommondata/", "ui_data/window/worldmap", "luacscript/x64/window/worldmap"} {
		tryStep("Copying game files with \""+q+"\" in the path", extractor, "extract", "--game", game, "--out", data, q, raw)
	}
	os.Unsetenv("BDOCT_MAXSIZE")
	var files []zipEntry
	for _, root := range []string{tex, raw} {
		base := filepath.Base(root)
		filepath.Walk(root, func(p string, fi os.FileInfo, err error) error {
			if err != nil || fi.IsDir() || fi.Size() > 8<<20 {
				return nil
			}
			rel, _ := filepath.Rel(root, p)
			if low := strings.ToLower(filepath.ToSlash(rel)); strings.Contains(low, "/waypoint") || strings.Contains(low, "/customization/") {
				return nil
			}
			files = append(files, zipEntry{name: base + "/" + filepath.ToSlash(rel), path: p})
			return nil
		})
	}
	// icons of vendor items the site doesn't have yet, from the last full run's data/icons
	nIcons := 0
	for _, l := range strings.Split(vendorIcons, "\n") {
		f := strings.SplitN(strings.TrimSpace(l), "\t", 2)
		if len(f) != 2 || strings.HasPrefix(f[0], "#") {
			continue
		}
		if p := filepath.Join(data, "icons", filepath.FromSlash(f[1])); fileExists(p) {
			files = append(files, zipEntry{name: "vendoricons/" + f[0] + ".webp", path: p})
			nIcons++
		}
	}
	fmt.Printf("vendor item icons: %d\n", nIcons)
	if p := filepath.Join(data, "bdoct-log.txt"); fileExists(p) {
		files = append(files, zipEntry{name: "bdoct-log.txt", path: p})
	}
	fmt.Printf("\n%d files. Packing…\n", len(files))
	os.RemoveAll(out)
	must0(os.MkdirAll(out, 0o755))
	writeZipsNamed(out, "bdoct-zones", files, int64(*maxZipMB)<<20)
	fmt.Println("\nDone! Upload every file inside this folder to the chat:")
	fmt.Println("  ", out)
}

// ---------------------------------------------------------------- --extract

// exportRaw copies the game files whose path contains one of --extract's fragments and zips them.
func exportRaw(extractor, data, out string) {
	game := findGame(*gameFlag)
	fmt.Println("Game folder:", game)
	openLog(data)
	raw := filepath.Join(data, "rawextract")
	_ = os.RemoveAll(raw)
	for _, q := range strings.Split(*extractFlag, ",") {
		if q = strings.TrimSpace(q); q != "" {
			tryStep("Copying game files with \""+q+"\" in the path", extractor, "extract", "--game", game, "--out", data, q, raw)
		}
	}
	var files []zipEntry
	filepath.Walk(raw, func(p string, fi os.FileInfo, err error) error {
		if err == nil && !fi.IsDir() {
			rel, _ := filepath.Rel(raw, p)
			files = append(files, zipEntry{name: filepath.ToSlash(rel), path: p})
		}
		return nil
	})
	if p := filepath.Join(data, "bdoct-log.txt"); fileExists(p) {
		files = append(files, zipEntry{name: "bdoct-log.txt", path: p})
	}
	fmt.Printf("\n%d files. Packing…\n", len(files))
	os.RemoveAll(out)
	must0(os.MkdirAll(out, 0o755))
	writeZipsNamed(out, "bdoct-raw", files, int64(*maxZipMB)<<20)
	fmt.Println("\nDone! Upload every file inside this folder to the chat:")
	fmt.Println("  ", out)
}

// gear for the profile board: weapons, armor (not costumes), accessories, artifacts and alchemy stones
func isGear(it map[string]any) bool {
	switch str(it["marketCategory"]) {
	case "Main Weapon", "Sub-weapon", "Awakening", "Armor", "Accessories", "Alchemy Stone":
		return true
	case "Artifact/Lightstone":
		return strings.Contains(strings.ToLower(str(it["marketSubCategory"])), "artifact")
	}
	switch str(it["category"]) {
	case "MainWeapon", "SubWeapon", "AwakeningWeapon", "Accessory":
		return true
	}
	return false
}
