package main

import (
	"encoding/binary"
	"encoding/json"
	"os"

	"github.com/idevelopthings/bdo-data-extractor/internal/tables"
)

func main() {
	bkd, _ := os.ReadFile(os.Args[1])
	rid, _ := os.ReadFile(os.Args[2])
	rm := tables.DecodeRegionMap("regionmap_new", bkd, rid)
	f, _ := os.Create(os.Args[3] + ".bin")
	binary.Write(f, binary.LittleEndian, rm.Pixels)
	f.Close()
	px := rm.Pixels
	rm.Pixels = nil
	b, _ := json.Marshal(rm)
	os.WriteFile(os.Args[3]+".json", b, 0o644)
	_ = px
}
