package main

import "unsafe"

func unsafe_ptr(p *uint16) unsafe.Pointer { return unsafe.Pointer(p) }
