// Procedural Founder’s Hall art adapted from the approved user-supplied Canvas preview.
// No images, web fonts, DOM operations or external dependencies.
type Point = { x: number; y: number };
type XYZ = [number, number, number];
interface FoundersOptions { scale?: number; showBase?: boolean; showProps?: boolean; level?: number; time?: number; }
    export function drawFoundersHall(ctx: CanvasRenderingContext2D, cx: number, cy: number, options: FoundersOptions = {}) {
      const {
        scale = 1,
        showBase = true,
        showProps = true,
        level = 1,
        time = 0,
      } = options;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      const INK = '#1c2026';
      const COS30 = 0.8660254;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;

      // 2:1 isometric projection (+x = front-right wing axis, +y = front-left forward axis, +z = up)
      const iso = (x: number, y: number, z = 0) => ({
        x: (x - y) * COS30,
        y: (x + y) * 0.5 - z,
      });

      const poly = (pts: Point[], fill: string | null, stroke = true, lw = 1.9) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.lineWidth = lw;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
      };

      const line3D = (a: XYZ, b: XYZ, color = INK, lw = 1.35) => {
        const p1 = iso(a[0], a[1], a[2]);
        const p2 = iso(b[0], b[1], b[2]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.stroke();
      };

      // Helper: Tall white-framed sash window on front (+y) brick facade
      const drawSashWindowFront = (x1: number, x2: number, yPlane: number, z1: number, z2: number, lit = false) => {
        // White stone lintel & sill
        poly([iso(x1 - 0.8, yPlane + 0.35, z1 - 1.2), iso(x2 + 0.8, yPlane + 0.35, z1 - 1.2), iso(x2 + 0.8, yPlane + 0.35, z1), iso(x1 - 0.8, yPlane + 0.35, z1)], '#f1ece1', true, 1.2);
        poly([iso(x1 - 0.8, yPlane + 0.35, z2), iso(x2 + 0.8, yPlane + 0.35, z2), iso(x2 + 0.8, yPlane + 0.35, z2 + 1.5), iso(x1 - 0.8, yPlane + 0.35, z2 + 1.5)], '#f1ece1', true, 1.2);
        // Outer white wooden sash casing
        poly([iso(x1, yPlane + 0.25, z1), iso(x2, yPlane + 0.25, z1), iso(x2, yPlane + 0.25, z2), iso(x1, yPlane + 0.25, z2)], '#f8fafc', true, 1.35);
        // Inner glass pane (cool daylight blue-slate or warm golden-amber interior)
        const padX = 0.85;
        const padZ = 1.0;
        const glassFill = lit ? '#fcd34d' : '#6586ad';
        poly([iso(x1 + padX, yPlane + 0.3, z1 + padZ), iso(x2 - padX, yPlane + 0.3, z1 + padZ), iso(x2 - padX, yPlane + 0.3, z2 - padZ), iso(x1 + padX, yPlane + 0.3, z2 - padZ)], glassFill, true, 1.15);
        // Specular reflection or warm highlight
        const xm = (x1 + x2) * 0.5;
        const zm = (z1 + z2) * 0.5;
        poly([iso(x1 + padX + 0.3, yPlane + 0.32, zm + 0.5), iso(xm - 0.2, yPlane + 0.32, zm + 0.5), iso(x2 - padX - 0.3, yPlane + 0.32, z2 - padZ - 0.5), iso(xm - 0.2, yPlane + 0.32, z2 - padZ - 0.5)], lit ? '#fef08a' : '#8cb0d9', false);
        // White meeting rail & vertical muntin
        line3D([x1 + 0.4, yPlane + 0.35, zm], [x2 - 0.4, yPlane + 0.35, zm], '#f8fafc', 1.4);
        line3D([xm, yPlane + 0.35, z1 + 0.5], [xm, yPlane + 0.35, z2 - 0.5], '#f8fafc', 1.0);
      };

      // Helper: Tall white-framed sash window on right depth (+x) brick facade
      const drawSashWindowRight = (xPlane: number, y1: number, y2: number, z1: number, z2: number, lit = false) => {
        poly([iso(xPlane + 0.35, y1 - 0.8, z1 - 1.2), iso(xPlane + 0.35, y2 + 0.8, z1 - 1.2), iso(xPlane + 0.35, y2 + 0.8, z1), iso(xPlane + 0.35, y1 - 0.8, z1)], '#e2dcd0', true, 1.2);
        poly([iso(xPlane + 0.35, y1 - 0.8, z2), iso(xPlane + 0.35, y2 + 0.8, z2), iso(xPlane + 0.35, y2 + 0.8, z2 + 1.5), iso(xPlane + 0.35, y1 - 0.8, z2 + 1.5)], '#e2dcd0', true, 1.2);
        poly([iso(xPlane + 0.25, y1, z1), iso(xPlane + 0.25, y2, z1), iso(xPlane + 0.25, y2, z2), iso(xPlane + 0.25, y1, z2)], '#e2e8f0', true, 1.35);
        const padY = 0.85;
        const padZ = 1.0;
        const glassFill = lit ? '#f59e0b' : '#527094';
        poly([iso(xPlane + 0.3, y1 + padY, z1 + padZ), iso(xPlane + 0.3, y2 - padY, z1 + padZ), iso(xPlane + 0.3, y2 - padY, z2 - padZ), iso(xPlane + 0.3, y1 + padY, z2 - padZ)], glassFill, true, 1.15);
        const ym = (y1 + y2) * 0.5;
        const zm = (z1 + z2) * 0.5;
        line3D([xPlane + 0.35, y1 + 0.4, zm], [xPlane + 0.35, y2 - 0.4, zm], '#e2e8f0', 1.4);
        line3D([xPlane + 0.35, ym, z1 + 0.5], [xPlane + 0.35, ym, z2 - 0.5], '#e2e8f0', 1.0);
      };

      // Helper: Romanesque white-trimmed semi-circular arched fanlight window/portal
      const drawRomanesqueArchWindow = (x1: number, x2: number, yPlane: number, z1: number, zSpring: number, zCrown: number, lit = true) => {
        const xm = (x1 + x2) * 0.5;
        const rx = (x2 - x1) * 0.5;
        const rz = zCrown - zSpring;

        // Limestone sill
        poly([iso(x1 - 1.1, yPlane + 0.4, z1 - 1.3), iso(x2 + 1.1, yPlane + 0.4, z1 - 1.3), iso(x2 + 1.1, yPlane + 0.4, z1), iso(x1 - 1.1, yPlane + 0.4, z1)], '#f1ece1', true, 1.25);

        // Outer cream-white Romanesque stone archivolt & jambs
        const outerPts = [
          iso(x1 - 1.1, yPlane + 0.3, zSpring),
          iso(x1 - 1.1, yPlane + 0.3, z1),
          iso(x2 + 1.1, yPlane + 0.3, z1),
          iso(x2 + 1.1, yPlane + 0.3, zSpring),
        ];
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * Math.PI;
          outerPts.push(iso(xm + Math.cos(a) * (rx + 1.1), yPlane + 0.3, zSpring + Math.sin(a) * (rz + 1.2)));
        }
        poly(outerPts, '#f8fafc', true, 1.45);

        // Inner arched glass fanlight + tall lower panes
        const innerPts = [
          iso(x1 + 0.4, yPlane + 0.38, zSpring),
          iso(x1 + 0.4, yPlane + 0.38, z1 + 0.5),
          iso(x2 - 0.4, yPlane + 0.38, z1 + 0.5),
          iso(x2 - 0.4, yPlane + 0.38, zSpring),
        ];
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * Math.PI;
          innerPts.push(iso(xm + Math.cos(a) * (rx - 0.4), yPlane + 0.38, zSpring + Math.sin(a) * (rz - 0.4)));
        }
        poly(innerPts, lit ? '#fcd34d' : '#6586ad', true, 1.25);

        // White transom bar & radial fanlight spokes
        line3D([x1 + 0.3, yPlane + 0.42, zSpring], [x2 - 0.3, yPlane + 0.42, zSpring], '#f8fafc', 1.45);
        line3D([xm, yPlane + 0.42, z1 + 0.5], [xm, yPlane + 0.42, zSpring], '#f8fafc', 1.15);
        for (const spokeAng of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
          line3D(
            [xm, yPlane + 0.42, zSpring],
            [xm + Math.cos(spokeAng) * (rx - 0.4), yPlane + 0.42, zSpring + Math.sin(spokeAng) * (rz - 0.4)],
            '#f8fafc',
            1.1
          );
        }
      };

      // Helper: Sculpted green foundation bush cluster
      const drawBush = (bx: number, by: number, bz: number, r: number) => {
        const puffs = [
          { dx: -3.4, dy: 3.4, dz: 0, rad: r * 0.78, col: '#3d8b3b' },
          { dx: 3.4, dy: -3.4, dz: 0, rad: r * 0.78, col: '#3d8b3b' },
          { dx: 0, dy: 0, dz: 1.8, rad: r, col: '#56ad46' },
          { dx: -1.8, dy: -1.8, dz: 4.0, rad: r * 0.62, col: '#79cf59' },
        ];
        for (const p of puffs) {
          const c = iso(bx + p.dx, by + p.dy, bz + p.dz);
          ctx.beginPath();
          ctx.arc(c.x, c.y, p.rad, 0, Math.PI * 2);
          ctx.fillStyle = p.col;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
      };

      // =====================================================================
      // 1. ISOMETRIC CAMPUS PLAZA, LAWN & CURVED WALKWAY (showBase)
      // =====================================================================
      if (showBase) {
        // Outer campus slab thickness
        poly([iso(-72, 62, 0), iso(72, 62, 0), iso(72, 62, -6), iso(-72, 62, -6)], '#8b919c', true, 1.9);
        poly([iso(72, -38, 0), iso(72, 62, 0), iso(72, 62, -6), iso(72, -38, -6)], '#6f7580', true, 1.9);
        // Main concrete plaza surface
        poly([iso(-72, -38, 0), iso(72, -38, 0), iso(72, 62, 0), iso(-72, 62, 0)], '#c4cad3', true, 1.9);

        // Lv 2 gold-inlaid stone plaza border
        if (level >= 2) {
          poly([iso(-69, -35, 0.3), iso(69, -35, 0.3), iso(69, 59, 0.3), iso(-69, 59, 0.3)], null, false);
          ctx.lineWidth = 2.0;
          ctx.strokeStyle = '#eab308';
          ctx.stroke();
        }

        // Front lawn turf panels flanking the central walkway
        poly([iso(-64, 24, 0.5), iso(-18, 24, 0.5), iso(-18, 49, 0.5), iso(-64, 49, 0.5)], '#55a149', true, 1.4);
        poly([iso(18, 24, 0.5), iso(64, 24, 0.5), iso(64, 49, 0.5), iso(18, 49, 0.5)], '#55a149', true, 1.4);

        // Curved cobblestone walkway leading from Central Pavilion to right campus path
        poly([iso(-16, 31, 0.7), iso(16, 31, 0.7), iso(22, 52, 0.7), iso(-12, 52, 0.7)], '#aeb5c0', true, 1.4);
        poly([iso(16, 46, 0.7), iso(68, 46, 0.7), iso(68, 56, 0.7), iso(12, 56, 0.7)], '#aeb5c0', true, 1.4);
        // Cobblestone joint lines
        for (const wy of [37, 43, 49]) {
          line3D([-12, wy, 0.75], [17, wy, 0.75], '#8a919c', 1.0);
        }
        for (const wx of [26, 38, 50, 62]) {
          line3D([wx, 46, 0.75], [wx, 56, 0.75], '#8a919c', 1.0);
        }
      }

      const zBase = 0;

      // Architectural elevation Z-coordinates
      const zBsmtTop = zBase + 9.5;     // Top of raised pale limestone basement
      const zSill1 = zBsmtTop + 1.5;    // Water-table limestone ledge
      const zBelt1 = zSill1 + 19.5;     // Continuous limestone belt between 1st & 2nd stories
      const zBelt2 = zBelt1 + 2.2;      // Top of 1st-2nd stringcourse
      const zWingCornice = zBelt2 + 19.5; // Top of 2nd story on Left & Right Wings
      const zWingEave = zWingCornice + 2.4;
      const zWingRidge = zWingEave + 17;

      const zPavBelt3 = zWingCornice;   // Stringcourse belt between 2nd & 3rd stories on Central Pavilion
      const zPavStory3Bot = zPavBelt3 + 2.0;
      const zPavCornice = zPavStory3Bot + 18.5; // 3rd story rises proud above wing roofs
      const zPavEave = zPavCornice + 2.4;
      const zPavRidge = zPavEave + 16.5;

      // =====================================================================
      // 2. RAISED PALE LIMESTONE BASEMENT (3-Part Stepped Footprint)
      // =====================================================================
      const drawBasementWindowFront = (x1: number, x2: number, yPlane: number) => {
        poly([iso(x1, yPlane + 0.25, zBase + 2.5), iso(x2, yPlane + 0.25, zBase + 2.5), iso(x2, yPlane + 0.25, zBase + 6.8), iso(x1, yPlane + 0.25, zBase + 6.8)], '#283240', true, 1.2);
        line3D([(x1 + x2) * 0.5, yPlane + 0.3, zBase + 2.5], [(x1 + x2) * 0.5, yPlane + 0.3, zBase + 6.8], '#cbd5e1', 1.0);
      };
      const drawBasementWindowRight = (xPlane: number, y1: number, y2: number) => {
        poly([iso(xPlane + 0.25, y1, zBase + 2.5), iso(xPlane + 0.25, y2, zBase + 2.5), iso(xPlane + 0.25, y2, zBase + 6.8), iso(xPlane + 0.25, y1, zBase + 6.8)], '#1e2631', true, 1.2);
        line3D([xPlane + 0.3, (y1 + y2) * 0.5, zBase + 2.5], [xPlane + 0.3, (y1 + y2) * 0.5, zBase + 6.8], '#94a3b8', 1.0);
      };

      // 2a. Left Wing Basement (x: -54..-18, y: 24)
      poly([iso(-54, 24, zBase), iso(-18, 24, zBase), iso(-18, 24, zBsmtTop), iso(-54, 24, zBsmtTop)], '#dcd6c8', true, 1.7);
      line3D([-54, 24, zBase + 4.8], [-18, 24, zBase + 4.8], '#a8a192', 1.0);
      drawBasementWindowFront(-48, -42, 24);
      drawBasementWindowFront(-31, -25, 24);

      // 2b. Right Wing Basement (x: 18..54, y: 24) + Right Depth Return (x: 54, y: -22..24)
      poly([iso(18, 24, zBase), iso(54, 24, zBase), iso(54, 24, zBsmtTop), iso(18, 24, zBsmtTop)], '#dcd6c8', true, 1.7);
      poly([iso(54, -22, zBase), iso(54, 24, zBase), iso(54, 24, zBsmtTop), iso(54, -22, zBsmtTop)], '#c4beb0', true, 1.7);
      line3D([18, 24, zBase + 4.8], [54, 24, zBase + 4.8], '#a8a192', 1.0);
      line3D([54, -22, zBase + 4.8], [54, 24, zBase + 4.8], '#918b7d', 1.0);
      drawBasementWindowFront(25, 31, 24);
      drawBasementWindowFront(42, 48, 24);
      drawBasementWindowRight(54, -12, -6);
      drawBasementWindowRight(54, 6, 12);

      // 2c. Projecting Central Pavilion Basement (x: -18..18, y: 31 + right return x: 18, y: 24..31)
      poly([iso(18, 24, zBase), iso(18, 31, zBase), iso(18, 31, zBsmtTop), iso(18, 24, zBsmtTop)], '#c4beb0', true, 1.7);
      poly([iso(-18, 31, zBase), iso(18, 31, zBase), iso(18, 31, zBsmtTop), iso(-18, 31, zBsmtTop)], '#e3ddd0', true, 1.7);
      line3D([-18, 31, zBase + 4.8], [18, 31, zBase + 4.8], '#a8a192', 1.0);
      drawBasementWindowFront(-11, -5, 31);
      drawBasementWindowFront(5, 11, 31);

      // Continuous Limestone Water-Table Sill Ledge (zBsmtTop .. zSill1)
      poly([iso(-54.6, 24.6, zBsmtTop), iso(-18, 24.6, zBsmtTop), iso(-18, 24.6, zSill1), iso(-54.6, 24.6, zSill1)], '#f2ede2', true, 1.4);
      poly([iso(18, 24.6, zBsmtTop), iso(54.6, 24.6, zBsmtTop), iso(54.6, 24.6, zSill1), iso(18, 24.6, zSill1)], '#f2ede2', true, 1.4);
      poly([iso(54.6, -22.6, zBsmtTop), iso(54.6, 24.6, zBsmtTop), iso(54.6, 24.6, zSill1), iso(54.6, -22.6, zSill1)], '#dfd9cc', true, 1.4);
      poly([iso(18.6, 24, zBsmtTop), iso(18.6, 31.6, zBsmtTop), iso(18.6, 31.6, zSill1), iso(18.6, 24, zSill1)], '#dfd9cc', true, 1.4);
      poly([iso(-18.6, 31.6, zBsmtTop), iso(18.6, 31.6, zBsmtTop), iso(18.6, 31.6, zSill1), iso(-18.6, 31.6, zSill1)], '#f5f0e6', true, 1.4);

      // =====================================================================
      // 3. LEFT WING (2 Brick Stories, 3 Window Bays, Hipped Slate Roof)
      // =====================================================================
      // Front red brick wall (x: -54..-18, y: 24)
      poly([iso(-54, 24, zSill1), iso(-18, 24, zSill1), iso(-18, 24, zWingCornice), iso(-54, 24, zWingCornice)], '#a14335', true, 1.8);
      for (const zb of [zSill1 + 6.5, zSill1 + 13, zBelt2 + 6.5, zBelt2 + 13]) {
        line3D([-53, 24, zb], [-19, 24, zb], 'rgba(62, 22, 16, 0.28)', 1.0);
      }
      // Stringcourse belt (1st-2nd floor) & boxed cream roof cornice
      poly([iso(-54.6, 24.5, zBelt1), iso(-18, 24.5, zBelt1), iso(-18, 24.5, zBelt2), iso(-54.6, 24.5, zBelt2)], '#f2ede2', true, 1.4);
      poly([iso(-55.2, 25.2, zWingCornice), iso(-18, 25.2, zWingCornice), iso(-18, 25.2, zWingEave), iso(-55.2, 25.2, zWingEave)], '#f2ede2', true, 1.5);

      // Left Wing 3 symmetrical window bays (1st & 2nd stories)
      const leftBays = [[-49.5, -43.5], [-39.0, -33.0], [-28.5, -22.5]];
      leftBays.forEach(([wx1, wx2], idx) => {
        drawSashWindowFront(wx1, wx2, 24, zSill1 + 3.0, zBelt1 - 2.2, idx === 1);
        drawSashWindowFront(wx1, wx2, 24, zBelt2 + 3.0, zWingCornice - 2.2, idx === 2);
      });

      // Left Wing Hipped Charcoal-Slate Roof
      const lwEaveX1 = -55.8, lwEaveX2 = -17.5;
      const lwEaveY1 = -23.5, lwEaveY2 = 25.6;
      const lwRidgeX1 = -40, lwRidgeX2 = -17.5, lwRidgeY = 1;
      poly([iso(lwEaveX1, lwEaveY1, zWingEave), iso(lwEaveX1, lwEaveY2, zWingEave), iso(lwRidgeX1, lwRidgeY, zWingRidge)], '#3a4352', true, 1.8);
      poly([iso(lwEaveX1, lwEaveY1, zWingEave), iso(lwEaveX2, lwEaveY1, zWingEave), iso(lwRidgeX2, lwRidgeY, zWingRidge), iso(lwRidgeX1, lwRidgeY, zWingRidge)], '#2a313d', true, 1.8);
      poly([iso(lwEaveX1, lwEaveY2, zWingEave), iso(lwEaveX2, lwEaveY2, zWingEave), iso(lwRidgeX2, lwRidgeY, zWingRidge), iso(lwRidgeX1, lwRidgeY, zWingRidge)], '#323a47', true, 1.8);
      line3D([lwRidgeX1, lwRidgeY, zWingRidge], [lwRidgeX2, lwRidgeY, zWingRidge], level >= 2 ? '#eab308' : '#525e73', 2.2);

      // =====================================================================
      // 4. RIGHT WING (2 Brick Stories, 3 Front Bays + 2 Side Bays, Hipped Roof)
      // =====================================================================
      // Front red brick wall (x: 18..54, y: 24) & Right depth wall (x: 54, y: -22..24)
      poly([iso(18, 24, zSill1), iso(54, 24, zSill1), iso(54, 24, zWingCornice), iso(18, 24, zWingCornice)], '#a14335', true, 1.8);
      poly([iso(54, -22, zSill1), iso(54, 24, zSill1), iso(54, 24, zWingCornice), iso(54, -22, zWingCornice)], '#853428', true, 1.8);
      for (const zb of [zSill1 + 6.5, zSill1 + 13, zBelt2 + 6.5, zBelt2 + 13]) {
        line3D([19, 24, zb], [53, 24, zb], 'rgba(62, 22, 16, 0.28)', 1.0);
        line3D([54, -21, zb], [54, 23, zb], 'rgba(45, 14, 10, 0.32)', 1.0);
      }

      // Stringcourse belt & boxed cream roof cornice
      poly([iso(18, 24.5, zBelt1), iso(54.6, 24.5, zBelt1), iso(54.6, 24.5, zBelt2), iso(18, 24.5, zBelt2)], '#f2ede2', true, 1.4);
      poly([iso(54.6, -22.5, zBelt1), iso(54.6, 24.5, zBelt1), iso(54.6, 24.5, zBelt2), iso(54.6, -22.5, zBelt2)], '#dfd9cc', true, 1.4);

      poly([iso(18, 25.2, zWingCornice), iso(55.2, 25.2, zWingCornice), iso(55.2, 25.2, zWingEave), iso(18, 25.2, zWingEave)], '#f2ede2', true, 1.5);
      poly([iso(55.2, -23.2, zWingCornice), iso(55.2, 25.2, zWingCornice), iso(55.2, 25.2, zWingEave), iso(55.2, -23.2, zWingEave)], '#dfd9cc', true, 1.5);

      // Right Wing 3 front window bays (1st & 2nd stories)
      const rightBays = [[22.5, 28.5], [33.0, 39.0], [43.5, 49.5]];
      rightBays.forEach(([wx1, wx2], idx) => {
        drawSashWindowFront(wx1, wx2, 24, zSill1 + 3.0, zBelt1 - 2.2, idx === 0);
        drawSashWindowFront(wx1, wx2, 24, zBelt2 + 3.0, zWingCornice - 2.2, idx === 1);
      });

      // Right Wing 2 side-return window bays on +x = 54 depth wall (1st & 2nd stories)
      const sideBays = [[-13.5, -6.5], [5.5, 12.5]];
      sideBays.forEach(([wy1, wy2], idx) => {
        drawSashWindowRight(54, wy1, wy2, zSill1 + 3.0, zBelt1 - 2.2, idx === 1);
        drawSashWindowRight(54, wy1, wy2, zBelt2 + 3.0, zWingCornice - 2.2, idx === 0);
      });

      // Right Wing Hipped Charcoal-Slate Roof
      const rwEaveX1 = 17.5, rwEaveX2 = 55.8;
      const rwEaveY1 = -23.5, rwEaveY2 = 25.6;
      const rwRidgeX1 = 17.5, rwRidgeX2 = 40, rwRidgeY = 1;
      poly([iso(rwEaveX1, rwEaveY1, zWingEave), iso(rwEaveX2, rwEaveY1, zWingEave), iso(rwRidgeX2, rwRidgeY, zWingRidge), iso(rwRidgeX1, rwRidgeY, zWingRidge)], '#2a313d', true, 1.8);
      poly([iso(rwEaveX1, rwEaveY2, zWingEave), iso(rwEaveX2, rwEaveY2, zWingEave), iso(rwRidgeX2, rwRidgeY, zWingRidge), iso(rwRidgeX1, rwRidgeY, zWingRidge)], '#323a47', true, 1.8);
      poly([iso(rwEaveX2, rwEaveY1, zWingEave), iso(rwEaveX2, rwEaveY2, zWingEave), iso(rwRidgeX2, rwRidgeY, zWingRidge)], '#222833', true, 1.8);
      line3D([rwRidgeX1, rwRidgeY, zWingRidge], [rwRidgeX2, rwRidgeY, zWingRidge], level >= 2 ? '#eab308' : '#525e73', 2.2);

      // =====================================================================
      // 5. PROJECTING 3-STORY CENTRAL PAVILION (x: -18..18, y: -22..31)
      // =====================================================================
      // Right return wall (x: 18, y: 24..31, zSill1 .. zPavCornice)
      poly([iso(18, 24, zSill1), iso(18, 31, zSill1), iso(18, 31, zPavCornice), iso(18, 24, zPavCornice)], '#853428', true, 1.85);
      // Front 3-story red brick facade (x: -18..18, y: 31, zSill1 .. zPavCornice)
      poly([iso(-18, 31, zSill1), iso(18, 31, zSill1), iso(18, 31, zPavCornice), iso(-18, 31, zPavCornice)], '#a14335', true, 1.85);

      // Subtle brick courses across all 3 stories
      for (const zb of [zSill1 + 6.5, zSill1 + 13, zBelt2 + 6.5, zBelt2 + 13, zPavStory3Bot + 6.2, zPavStory3Bot + 12.4]) {
        line3D([-17, 31, zb], [17, 31, zb], 'rgba(62, 22, 16, 0.28)', 1.0);
      }

      // Continuous Limestone Stringcourse Belt 1 (between 1st & 2nd stories)
      poly([iso(18.5, 24, zBelt1), iso(18.5, 31.6, zBelt1), iso(18.5, 31.6, zBelt2), iso(18.5, 24, zBelt2)], '#dfd9cc', true, 1.4);
      poly([iso(-18.6, 31.6, zBelt1), iso(18.6, 31.6, zBelt1), iso(18.6, 31.6, zBelt2), iso(-18.6, 31.6, zBelt2)], '#f2ede2', true, 1.45);

      // Continuous Limestone Stringcourse Belt 2 (between 2nd & 3rd stories)
      poly([iso(18.5, 23.5, zPavBelt3), iso(18.5, 31.6, zPavBelt3), iso(18.5, 31.6, zPavStory3Bot), iso(18.5, 23.5, zPavStory3Bot)], '#dfd9cc', true, 1.4);
      poly([iso(-18.6, 31.6, zPavBelt3), iso(18.6, 31.6, zPavBelt3), iso(18.6, 31.6, zPavStory3Bot), iso(-18.6, 31.6, zPavStory3Bot)], '#f2ede2', true, 1.45);

      // 5a. Central Pavilion 1st Floor: Twin White-Trimmed Romanesque Arched Fanlight Windows
      drawRomanesqueArchWindow(-13.8, -2.6, 31, zSill1 + 2.2, zSill1 + 11.2, zSill1 + 15.8, true);
      drawRomanesqueArchWindow(2.6, 13.8, 31, zSill1 + 2.2, zSill1 + 11.2, zSill1 + 15.8, true);

      // 5b. Central Pavilion 2nd Floor: Carved Cream Limestone "FOUNDERS HALL" Plaque + 3 Windows
      const plX1 = -10.5, plX2 = 10.5;
      const plZ1 = zBelt2 + 0.5, plZ2 = zBelt2 + 4.3;
      poly([iso(plX1, 31.4, plZ1), iso(plX2, 31.4, plZ1), iso(plX2, 31.4, plZ2), iso(plX1, 31.4, plZ2)], '#ebe4cf', true, 1.35);

      // Isometric skewed engraved text: "FOUNDERS HALL"
      ctx.save();
      const plCenter = iso(0, 31.55, (plZ1 + plZ2) * 0.5 - 1.0);
      ctx.translate(plCenter.x, plCenter.y);
      ctx.transform(COS30, 0.5, 0, 1, 0, 0);
      ctx.fillStyle = '#332924';
      ctx.font = '800 2.65px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FOUNDERS HALL', 0, 0);
      ctx.restore();

      const pavBays = [[-14.2, -8.2], [-3.0, 3.0], [8.2, 14.2]];
      pavBays.forEach(([wx1, wx2], idx) => {
        drawSashWindowFront(wx1, wx2, 31, zBelt2 + 5.2, zPavBelt3 - 1.8, idx === 1);
      });

      // 5c. Central Pavilion 3rd Floor: 3 Tall White-Framed Windows rising proud above wing roofs
      pavBays.forEach(([wx1, wx2], idx) => {
        drawSashWindowFront(wx1, wx2, 31, zPavStory3Bot + 2.6, zPavCornice - 2.0, idx !== 1);
      });

      // Boxed Cream Roof Cornice around Central Pavilion
      poly([iso(19.2, -23.2, zPavCornice), iso(19.2, 32.2, zPavCornice), iso(19.2, 32.2, zPavEave), iso(19.2, -23.2, zPavEave)], '#dfd9cc', true, 1.55);
      poly([iso(-19.2, 32.2, zPavCornice), iso(19.2, 32.2, zPavCornice), iso(19.2, 32.2, zPavEave), iso(-19.2, 32.2, zPavEave)], '#f2ede2', true, 1.55);

      // 5d. Central Pavilion Hipped Charcoal-Slate Roof
      const pEaveX1 = -19.8, pEaveX2 = 19.8;
      const pEaveY1 = -23.8, pEaveY2 = 32.8;
      const pRidgeX = 0, pRidgeY1 = -7, pRidgeY2 = 16;

      // Left hip slope
      poly([iso(pEaveX1, pEaveY1, zPavEave), iso(pEaveX1, pEaveY2, zPavEave), iso(pRidgeX, pRidgeY2, zPavRidge), iso(pRidgeX, pRidgeY1, zPavRidge)], '#3d4657', true, 1.85);
      // Back hip slope
      poly([iso(pEaveX1, pEaveY1, zPavEave), iso(pEaveX2, pEaveY1, zPavEave), iso(pRidgeX, pRidgeY1, zPavRidge)], '#2a313d', true, 1.85);
      // Right hip slope
      poly([iso(pEaveX2, pEaveY1, zPavEave), iso(pEaveX2, pEaveY2, zPavEave), iso(pRidgeX, pRidgeY2, zPavRidge), iso(pRidgeX, pRidgeY1, zPavRidge)], '#232934', true, 1.85);
      // Front hip slope
      poly([iso(pEaveX1, pEaveY2, zPavEave), iso(pEaveX2, pEaveY2, zPavEave), iso(pRidgeX, pRidgeY2, zPavRidge)], '#323a47', true, 1.85);

      // Slate course lines & ridge cap
      line3D([pRidgeX, pRidgeY1, zPavRidge], [pRidgeX, pRidgeY2, zPavRidge], level >= 2 ? '#facc15' : '#5b687d', level >= 2 ? 2.8 : 2.3);

      // =====================================================================
      // 6. SQUARE RED-BRICK BELFRY BASE, OPEN WHITE BELL-COTE CUPOLA,
      //    HANGING BRONZE BELL, PYRAMIDAL SLATE SPIRE & CROSS FINIAL
      // =====================================================================
      const bX1 = -6.8, bX2 = 6.8;
      const bY1 = 13.0, bY2 = 26.6;
      const bMidX = 0, bMidY = (bY1 + bY2) * 0.5;
      const zBelfryBot = zPavEave + 3.5;
      const zBrickTop = zPavRidge + 6.5;
      const zCupolaTop = zBrickTop + 11.5;
      const zSpirePeak = zCupolaTop + 21.5;

      // 6a. Square Red-Brick Belfry Base emerging from front slate roof slope
      poly([iso(bX1, bY2, zBelfryBot), iso(bX2, bY2, zBelfryBot), iso(bX2, bY2, zBrickTop), iso(bX1, bY2, zBrickTop)], '#a14335', true, 1.75);
      poly([iso(bX2, bY1, zBelfryBot + 5.5), iso(bX2, bY2, zBelfryBot), iso(bX2, bY2, zBrickTop), iso(bX2, bY1, zBrickTop)], '#853428', true, 1.75);

      // Cream limestone cornice collar at top of brick belfry base
      poly([iso(bX1 - 0.8, bY2 + 0.8, zBrickTop - 1.6), iso(bX2 + 0.8, bY2 + 0.8, zBrickTop - 1.6), iso(bX2 + 0.8, bY2 + 0.8, zBrickTop), iso(bX1 - 0.8, bY2 + 0.8, zBrickTop)], '#f2ede2', true, 1.4);
      poly([iso(bX2 + 0.8, bY1 - 0.8, zBrickTop - 1.6), iso(bX2 + 0.8, bY2 + 0.8, zBrickTop - 1.6), iso(bX2 + 0.8, bY2 + 0.8, zBrickTop), iso(bX2 + 0.8, bY1 - 0.8, zBrickTop)], '#dfd9cc', true, 1.4);

      // 6b. Open White Bell-Cote Cupola with Visible Hanging Bronze Bell
      // Cupola floor deck & dark interior shadow depth
      poly([iso(bX1, bY1, zBrickTop), iso(bX2, bY1, zBrickTop), iso(bX2, bY2, zBrickTop), iso(bX1, bY2, zBrickTop)], '#cbd5e1', true, 1.4);
      poly([iso(bX1 + 1.2, bY1 + 1.2, zBrickTop + 0.5), iso(bX2 - 1.2, bY1 + 1.2, zBrickTop + 0.5), iso(bX2 - 1.2, bY2 - 1.2, zCupolaTop - 1.5), iso(bX1 + 1.2, bY2 - 1.2, zCupolaTop - 1.5)], level >= 2 ? '#fef08a' : '#26303d', false);

      // Back-left white post
      poly([iso(bX1, bY1, zBrickTop), iso(bX1 + 1.6, bY1 + 1.6, zBrickTop), iso(bX1 + 1.6, bY1 + 1.6, zCupolaTop), iso(bX1, bY1, zCupolaTop)], '#e2e8f0', true, 1.35);

      // Hanging Bronze Bell suspended inside the open cupola
      const bellTop = iso(bMidX, bMidY, zCupolaTop - 2.2);
      const bellRimL = iso(bMidX - 2.6, bMidY + 1.2, zBrickTop + 3.2);
      const bellRimR = iso(bMidX + 2.6, bMidY - 1.2, zBrickTop + 3.2);
      const bellClapper = iso(bMidX, bMidY, zBrickTop + 2.0);
      // Yoke beam
      line3D([bX1 + 1.5, bMidY, zCupolaTop - 2.0], [bX2 - 1.5, bMidY, zCupolaTop - 2.0], '#475569', 1.6);
      // Clapper
      ctx.beginPath();
      ctx.arc(bellClapper.x, bellClapper.y, 1.3, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Bell body
      ctx.beginPath();
      ctx.moveTo(bellTop.x - 1.5, bellTop.y);
      ctx.quadraticCurveTo(bellTop.x - 2.2, (bellTop.y + bellRimL.y) * 0.5, bellRimL.x, bellRimL.y);
      ctx.lineTo(bellRimR.x, bellRimR.y);
      ctx.quadraticCurveTo(bellTop.x + 2.2, (bellTop.y + bellRimR.y) * 0.5, bellTop.x + 1.5, bellTop.y);
      ctx.closePath();
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // White Cupola Rails & Front 3 White Corner Posts
      const postCoords = [
        [bX1, bY2 - 1.6, bX1 + 1.6, bY2], // Front-left post
        [bX2 - 1.6, bY1, bX2, bY1 + 1.6], // Back-right post
        [bX2 - 1.6, bY2 - 1.6, bX2, bY2], // Front-center-most post
      ];
      for (const [px1, py1, px2, py2] of postCoords) {
        poly([iso(px1, py2, zBrickTop), iso(px2, py2, zBrickTop), iso(px2, py2, zCupolaTop), iso(px1, py2, zCupolaTop)], '#f8fafc', true, 1.45);
        poly([iso(px2, py1, zBrickTop), iso(px2, py2, zBrickTop), iso(px2, py2, zCupolaTop), iso(px2, py1, zCupolaTop)], '#e2e8f0', true, 1.45);
      }
      // White upper cupola architrave lintel & lower balustrade rail
      poly([iso(bX1 - 0.9, bY2 + 0.9, zCupolaTop - 1.8), iso(bX2 + 0.9, bY2 + 0.9, zCupolaTop - 1.8), iso(bX2 + 0.9, bY2 + 0.9, zCupolaTop), iso(bX1 - 0.9, bY2 + 0.9, zCupolaTop)], '#f8fafc', true, 1.45);
      poly([iso(bX2 + 0.9, bY1 - 0.9, zCupolaTop - 1.8), iso(bX2 + 0.9, bY2 + 0.9, zCupolaTop - 1.8), iso(bX2 + 0.9, bY2 + 0.9, zCupolaTop), iso(bX2 + 0.9, bY1 - 0.9, zCupolaTop)], '#e2e8f0', true, 1.45);

      // 6c. Steeply Pitched 4-Sided Charcoal-Slate Pyramidal Spire
      const spX1 = bX1 - 1.2, spX2 = bX2 + 1.2;
      const spY1 = bY1 - 1.2, spY2 = bY2 + 1.2;
      poly([iso(spX1, spY2, zCupolaTop), iso(spX2, spY2, zCupolaTop), iso(bMidX, bMidY, zSpirePeak)], '#374151', true, 1.8);
      poly([iso(spX2, spY1, zCupolaTop), iso(spX2, spY2, zCupolaTop), iso(bMidX, bMidY, zSpirePeak)], '#252c37', true, 1.8);

      // Slate shingle courses on spire
      for (const st of [0.34, 0.66]) {
        const sx1 = spX1 + (bMidX - spX1) * st;
        const sx2 = spX2 + (bMidX - spX2) * st;
        const sy1 = spY1 + (bMidY - spY1) * st;
        const sy2 = spY2 + (bMidY - spY2) * st;
        const sz = zCupolaTop + (zSpirePeak - zCupolaTop) * st;
        line3D([sx1, sy2, sz], [sx2, sy2, sz], 'rgba(15, 23, 42, 0.42)', 1.0);
        line3D([sx2, sy1, sz], [sx2, sy2, sz], 'rgba(15, 23, 42, 0.48)', 1.0);
      }

      if (level >= 2) {
        line3D([spX2, spY2, zCupolaTop], [bMidX, bMidY, zSpirePeak], '#facc15', 2.2);
      }

      // 6d. Cross Finial at the Peak of the Spire
      const crossBase = iso(bMidX, bMidY, zSpirePeak);
      const crossTop = iso(bMidX, bMidY, zSpirePeak + 9.5);
      const crossArmY = iso(bMidX, bMidY, zSpirePeak + 6.4).y;
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(crossBase.x, crossBase.y);
      ctx.lineTo(crossTop.x, crossTop.y);
      ctx.moveTo(crossTop.x - 3.6, crossArmY);
      ctx.lineTo(crossTop.x + 3.6, crossArmY);
      ctx.stroke();

      ctx.strokeStyle = level >= 2 ? '#fde047' : '#eab308';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(crossBase.x, crossBase.y);
      ctx.lineTo(crossTop.x, crossTop.y);
      ctx.moveTo(crossTop.x - 3.6, crossArmY);
      ctx.lineTo(crossTop.x + 3.6, crossArmY);
      ctx.stroke();
      ctx.restore();

      // =====================================================================
      // 7. COMBINED FACULTY OFFICE & PRESIDENT'S HOUSE PROPS (showProps)
      // =====================================================================
      if (showProps) {
        // 7a. Presidential Crest Banner (from President's House) on Central Pavilion Pier
        poly([iso(-1.8, 31.4, zSill1 + 4.5), iso(1.8, 31.4, zSill1 + 4.5), iso(1.8, 31.4, zSill1 + 13.5), iso(-1.8, 31.4, zSill1 + 13.5)], '#1e3a8a', true, 1.35);
        poly([iso(-1.8, 31.4, zSill1 + 3.0), iso(0, 31.4, zSill1 + 1.5), iso(1.8, 31.4, zSill1 + 3.0), iso(1.8, 31.4, zSill1 + 4.5), iso(-1.8, 31.4, zSill1 + 4.5)], '#eab308', true, 1.2);
        const crestStar = iso(0, 31.55, zSill1 + 9.2);
        ctx.beginPath();
        ctx.arc(crestStar.x, crestStar.y, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();

        // 7b. Lush Sculpted Foundation Bushes nestled in front of twin arches & lawn
        drawBush(-13, 34.5, zBase + 2.5, 6.2);
        drawBush(-5.5, 34.5, zBase + 2.5, 5.6);
        drawBush(5.5, 34.5, zBase + 2.5, 5.6);
        drawBush(13, 34.5, zBase + 2.5, 6.2);

        // Wing foundation shrubs along curved front walkway & lawn
        drawBush(-48, 28, zBase + 2.5, 6.5);
        drawBush(-39, 28, zBase + 2.5, 6.0);
        drawBush(34, 28, zBase + 2.5, 6.2);
        drawBush(44, 28, zBase + 2.5, 6.8);

        // 7c. Navy-Blue "FACULTY" Sign Plaque near Left Wing (from Faculty Office)
        const fx1 = -52, fx2 = -36, fy = 39;
        line3D([fx1 + 2.5, fy, zBase], [fx1 + 2.5, fy, zBase + 8], '#2b303a', 2.0);
        line3D([fx2 - 2.5, fy, zBase], [fx2 - 2.5, fy, zBase + 8], '#2b303a', 2.0);
        poly([iso(fx1, fy, zBase + 6.5), iso(fx2, fy, zBase + 6.5), iso(fx2, fy, zBase + 13.0), iso(fx1, fy, zBase + 13.0)], '#1e3a8a', true, 1.65);
        ctx.save();
        const facCenter = iso((fx1 + fx2) * 0.5, fy + 0.25, zBase + 8.6);
        ctx.translate(facCenter.x, facCenter.y);
        ctx.transform(COS30, 0.5, 0, 1, 0, 0);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 3.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FACULTY', 0, 0);
        ctx.restore();

        // 7d. "E=mc² QUIZ!" A-Frame Chalkboard Easel beside front path (from Faculty Office)
        const ex1 = -31, ex2 = -18, eMidX = (ex1 + ex2) * 0.5, ey = 46;
        line3D([eMidX, ey - 3.2, zBase], [eMidX, ey, zBase + 14.5], '#6b4226', 2.0);
        line3D([ex1 + 1.4, ey, zBase], [ex1 + 2.0, ey, zBase + 16.0], '#7c4d2b', 2.0);
        line3D([ex2 - 1.4, ey, zBase], [ex2 - 2.0, ey, zBase + 16.0], '#7c4d2b', 2.0);
        poly([iso(ex1, ey, zBase + 5.0), iso(ex2, ey, zBase + 5.0), iso(ex2, ey, zBase + 15.2), iso(ex1, ey, zBase + 15.2)], '#1e4d3b', true, 1.7);
        poly([iso(ex1 - 0.5, ey + 0.4, zBase + 4.3), iso(ex2 + 0.5, ey + 0.4, zBase + 4.3), iso(ex2 + 0.5, ey + 0.4, zBase + 5.5), iso(ex1 - 0.5, ey + 0.4, zBase + 5.5)], '#a47148', true, 1.2);

        ctx.save();
        const eqCenter = iso(eMidX, ey + 0.2, zBase + 9.2);
        ctx.translate(eqCenter.x, eqCenter.y);
        ctx.transform(COS30, 0.5, 0, 1, 0, 0);
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.font = 'bold 3.8px sans-serif';
        ctx.fillText('E=mc²', 0, -0.6);
        ctx.fillStyle = '#fde047';
        ctx.font = '800 3.5px sans-serif';
        ctx.fillText('QUIZ!', 0, 3.6);
        ctx.restore();

        // 7e. Flagpole Flying a Cedarville Gold Pennant on Right Plaza (from President's House)
        const px = 55, py = 36;
        const poleBase = iso(px, py, zBase);
        const poleTop = iso(px, py, zBase + 42);
        ctx.beginPath();
        ctx.ellipse(poleBase.x, poleBase.y, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(poleBase.x, poleBase.y);
        ctx.lineTo(poleTop.x, poleTop.y);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Animated fluttering Cedarville gold pennant
        const flutter = Math.sin((time || 0) / 240) * 1.4;
        ctx.beginPath();
        ctx.moveTo(poleTop.x, poleTop.y + 2);
        ctx.quadraticCurveTo(poleTop.x + 9, poleTop.y + 3 + flutter, poleTop.x + 18, poleTop.y + 6.5 - flutter * 0.6);
        ctx.quadraticCurveTo(poleTop.x + 9, poleTop.y + 9 + flutter, poleTop.x, poleTop.y + 11);
        ctx.closePath();
        ctx.fillStyle = '#eab308';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Gold finial ball atop flagpole
        ctx.beginPath();
        ctx.arc(poleTop.x, poleTop.y, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }


