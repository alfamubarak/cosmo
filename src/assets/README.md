# Assets

User-supplied assets only. Nothing in this folder is downloaded or generated
on the user's behalf.

Note: files that must be loaded by URL at runtime without a bundle-time import
(such as the loading background) belong in **`public/assets/`**, not here.

Suggested layout as assets arrive:

```
src/assets/
├── textures/
│   ├── earth/        earth day map, normal map, specular/roughness, clouds
│   ├── planets/      per-planet maps for Sections 06–07
│   └── deep-space/   nebula, galaxy, black-hole imagery for Section 09
├── fonts/            COSMOS webfonts (.woff2) and licence files
└── missions/         spacecraft imagery for Section 08
```

When an asset is missing, the exact requirement (section, format, resolution,
reason, destination path) is reported before any implementation starts.
