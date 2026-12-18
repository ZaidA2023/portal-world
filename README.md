# Portal world

A first person Three.js scene where you place a blue and an orange portal on any wall or floor, look through one to see out of the other, and walk through them.

**Play it:** https://zaida2023.github.io/portal-world/

Built by Austin Jia, Bill Ma and Zaid Albustami.

## Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse and look around |
| W A S D | Move |
| Space | Jump |
| Left click | Place the blue portal |
| Right click | Place the orange portal |
| Shift | Toggle a top down view |
| Q | Toggle debug view |
| 1 to 9 | In debug view, show the portal render at that recursion depth |

## How it works

Each portal is a plane textured with a live render target. Every frame, a camera is placed behind the other portal, mirroring the player's position and angle, and renders the scene into that texture. Portals seen through portals are rendered recursively, a set number of levels deep. A GLSL shader samples the texture in screen space so the view lines up from any angle, and a clipping plane hides anything between the portal camera and the far portal's wall.

## Run it locally

The page loads Three.js as an ES module, so it has to be served rather than opened as a file:

```
python3 -m http.server 8001
```

Then open http://localhost:8001.
