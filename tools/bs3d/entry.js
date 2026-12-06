// Bundled by the "Black Spirit model" workflow into public/vendor/bs3d.js (three.js + the glTF loader),
// so the app can draw the Black Spirit without any outside script (the site's CSP allows only its own files).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
window.BS3D = { THREE, GLTFLoader };
