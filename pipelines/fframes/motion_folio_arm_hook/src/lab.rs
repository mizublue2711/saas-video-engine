//! Monochrome B&W CAD stage: transparent 3D background so the SVG `#050507 -> #0B0D11` grid
//! shows behind the robot, paired with a dark obsidian calibration deck, silver/slate
//! tray guides, and a sleek anodized letter rack.

use std::f32::consts::TAU;

use fframes::three_d::*;

use crate::effects;

/// A strip of floor trim from `a` to `b`, with world-space UVs.
fn strip(a: Vec2, b: Vec2, width: f32, y: f32) -> Geometry {
    let len = a.distance(b);
    let dir = (b - a) / len;
    let angle = dir.y.atan2(dir.x);
    let mid = (a + b) * 0.5;
    let mut g = Geometry::floor(len, width)
        .rotate_y(-angle)
        .translate(mid.x, y, mid.y);
    g.uvs = g.positions.iter().map(|p| Vec2::new(p.x, p.z)).collect();
    g
}

/// The stage light nodes updated dynamically per frame.
pub struct Lab {
    pub key: NodeId,
    pub rim_silver: NodeId,
    pub fill_slate: NodeId,
    pub ambient: NodeId,
    pub trim_bright: NodeId,
    pub trim_slate: NodeId,
}

/// Pure neutral monochrome studio environment so the ceramic arm catches crisp silver and
/// white edge reflections against a transparent background.
fn environment(level: f32) -> Environment {
    Environment::Studio(Studio {
        sky: Rgb::hex(0x1a1d24),
        horizon: Rgb::hex(0x0b0d11),
        ground: Rgb::hex(0x050507),
        softboxes: vec![
            // Crisp neutral white overhead strip
            SoftBox::new(vec3(0.0, 1.0, 0.2), 18.0, 62.0, Rgb::hex(0xffffff) * 3.2),
            // Silver-white left-rear rim panel
            SoftBox::new(vec3(-0.9, 0.45, -0.3), 14.0, 52.0, Rgb::hex(0xe2e8f0) * 2.6),
            // Slate right-front fill panel
            SoftBox::new(vec3(0.95, 0.35, 0.55), 12.0, 48.0, Rgb::hex(0x64748b) * 2.0),
            // Crisp neutral front fill so 3D typography faces read razor-sharp white
            SoftBox::new(vec3(0.15, 0.55, 0.95), 56.0, 16.0, Rgb::hex(0xffffff) * 2.1),
        ],
        intensity: 0.72 * level,
        rotation: 0.0,
    })
}

/// Builds the minimalist dark digital deck, CAD grid mat, output rails, and letter rack.
pub fn build(scene: &mut Scene, font: &[u8]) -> Lab {
    scene.background = Background::Transparent;
    scene.fog = None;
    // Reflect the arm and illuminated letters subtly on the obsidian calibration deck.
    scene.reflector = Some(Reflector::floor());

    // Compact obsidian deck slab so the transparent SVG CAD space frames it cleanly.
    let mut deck = Geometry::floor(6.8, 4.9).translate(0.0, -0.002, 0.15);
    deck.uvs = deck.positions.iter().map(|p| vec2(p.x, p.z)).collect();
    let deck_grid = effects::grid_texture(
        0.2,
        5,
        Rgb::hex(0x1a1d24),
        Rgb::hex(0x64748b),
        Rgb::hex(0x050507),
    );
    let deck_mat = Material::standard(0xffffff)
        .roughness(0.32)
        .metalness(0.28)
        .env_intensity(0.75)
        .reflection(0.45)
        .map(deck_grid);
    scene.add(Node::mesh(deck, deck_mat).shadows(false, true));

    // Subtle beveled outer perimeter frame around the deck
    let (dx0, dx1, dz0, dz1) = (-3.4f32, 3.4f32, -2.3f32, 2.6f32);
    let frame_geo = Geometry::merge([
        strip(vec2(dx0, dz0), vec2(dx1, dz0), 0.025, 0.002),
        strip(vec2(dx0, dz1), vec2(dx1, dz1), 0.025, 0.002),
        strip(vec2(dx0, dz0), vec2(dx0, dz1), 0.025, 0.002),
        strip(vec2(dx1, dz0), vec2(dx1, dz1), 0.025, 0.002),
    ]);
    let trim_slate = scene.add(
        Node::mesh(
            frame_geo,
            Material::standard(0x0b0d11).emissive(0x64748b, 1.2),
        )
        .shadows(false, false),
    );

    // Dashed circular reach boundary around the robot base
    let dash_paint = Material::standard(0x0b0d11).emissive(0xe2e8f0, 0.75);
    let dashes = Geometry::merge((0..48).filter(|i| i % 2 == 0).map(|i| {
        let a0 = i as f32 / 48.0 * TAU;
        let a1 = (i as f32 + 1.0) / 48.0 * TAU;
        strip(
            vec2(a0.sin(), a0.cos()) * 1.98,
            vec2(a1.sin(), a1.cos()) * 1.98,
            0.016,
            0.003,
        )
    }));
    scene.add(Node::mesh(dashes, dash_paint).shadows(false, false));

    let ring = Geometry::ring(0.62, 0.642, 96)
        .rotate_x(deg(-90.0))
        .translate(0.0, 0.003, 0.0);
    scene.add(
        Node::mesh(ring, Material::standard(0x0b0d11).emissive(0x64748b, 1.15))
            .shadows(false, false),
    );

    // Output tray outline framing "2026" and "MOTION FOLIO"
    let (tx0, tx1, tz0, tz1) = (-1.92f32, 1.92f32, 0.54f32, 1.72f32);
    let tray = Geometry::merge([
        strip(vec2(tx0, tz0), vec2(tx1, tz0), 0.018, 0.0035),
        strip(vec2(tx0, tz1), vec2(tx1, tz1), 0.018, 0.0035),
        strip(vec2(tx0, tz0), vec2(tx0, tz1), 0.018, 0.0035),
        strip(vec2(tx1, tz0), vec2(tx1, tz1), 0.018, 0.0035),
    ]);
    let trim_bright = scene.add(
        Node::mesh(tray, Material::standard(0x0b0d11).emissive(0xe2e8f0, 1.35))
            .shadows(false, false),
    );

    // Inner calibration mat inside the output tray (fine 5 cm cells)
    let mut mat = Geometry::floor(3.8, 1.14).translate(0.0, 0.0022, 1.13);
    mat.uvs = mat.positions.iter().map(|p| vec2(p.x, p.z)).collect();
    let mat_grid = effects::grid_texture(
        0.05,
        5,
        Rgb::hex(0x1a1d24),
        Rgb::hex(0x64748b),
        Rgb::hex(0x0b0d11),
    );
    scene.add(
        Node::mesh(
            mat,
            Material::standard(0xffffff)
                .roughness(0.45)
                .metalness(0.2)
                .map(mat_grid),
        )
        .shadows(false, true),
    );

    // Subtle deck stencil markings
    let stencil = |text: &str, size: f32, at: Vec3, yaw: f32| -> Option<Geometry> {
        let g = Geometry::text(font, text, size, 0.002, 0.0).ok()?;
        let c = g.bounds().center();
        Some(
            g.translate(-c.x, -c.y, 0.0)
                .rotate_x(deg(-90.0))
                .rotate_y(yaw)
                .translate(at.x, 0.0035, at.z),
        )
    };
    let mut stencils = Vec::new();
    stencils.extend(stencil("MF-26", 0.17, vec3(1.42, 0.0, -0.68), deg(-25.0)));
    stencils.extend(stencil("FOLIO RACK", 0.10, vec3(1.82, 0.0, -1.62), 0.0));
    stencils.extend(stencil("OUTPUT BAY", 0.10, vec3(1.42, 0.0, 1.92), 0.0));
    if !stencils.is_empty() {
        scene.add(
            Node::mesh(
                Geometry::merge(stencils),
                Material::standard(0x64748b).roughness(0.55),
            )
            .shadows(false, false),
        );
    }

    // Minimal anodized dark plinth under the upper "2026" hero row so it floats cleanly above MOTION FOLIO
    scene.add(
        Node::mesh(
            Geometry::rounded_box(2.08, 0.42, 0.28, 0.016, 2).translate(0.0, 0.21, crate::YEAR_Z),
            Material::metal(0x1a1d24, 0.30),
        )
        .shadows(false, true),
    );
    scene.add(
        Node::mesh(
            Geometry::rounded_box(2.10, 0.01, 0.016, 0.002, 1).translate(
                0.0,
                0.422,
                crate::YEAR_Z + 0.138,
            ),
            Material::standard(0x0b0d11).emissive(0xffffff, 2.2),
        )
        .shadows(false, false),
    );

    // Anodized dark letter rack for waiting "FOLIO" pieces
    let rack_alu = Material::metal(0x1a1d24, 0.34);
    scene.add(
        Node::mesh(
            Geometry::rounded_box(3.4, 0.02, 0.34, 0.008, 2).translate(0.0, 0.01, crate::RACK_Z),
            Material::metal(0x0b0d11, 0.42),
        )
        .shadows(false, true),
    );
    for z in [crate::RACK_Z - 0.13, crate::RACK_Z + 0.13] {
        scene.add(
            Node::mesh(
                Geometry::rounded_box(3.3, 0.036, 0.036, 0.006, 2).translate(0.0, 0.11, z),
                rack_alu.clone(),
            )
            .shadows(false, true),
        );
        scene.add(
            Node::mesh(
                Geometry::rounded_box(3.3, 0.006, 0.01, 0.002, 1).translate(0.0, 0.132, z),
                Material::standard(0x0b0d11).emissive(0xe2e8f0, 1.1),
            )
            .shadows(false, false),
        );
    }
    let posts = Geometry::merge((0..6).flat_map(|i| {
        let x = -1.45 + i as f32 * 0.58;
        [crate::RACK_Z - 0.13, crate::RACK_Z + 0.13]
            .map(|z| Geometry::rounded_box(0.036, 0.11, 0.036, 0.006, 1).translate(x, 0.055, z))
    }));
    scene.add(Node::mesh(posts, rack_alu).shadows(false, true));

    // Lighting rig: crisp neutral white key + silver rim + slate fill (pure B&W)
    let key = scene.add(Node::light(
        Light::sun(Rgb::hex(0xffffff), 0.0, vec3(2.2, 6.8, 4.2)).with_shadow(Shadow {
            map_size: 2048,
            softness: 3.5,
            strength: 0.85,
            bounds: Some(Aabb {
                min: vec3(-3.4, 0.0, -2.4),
                max: vec3(3.4, 3.2, 2.6),
            }),
            ..Default::default()
        }),
    ));
    let rim_silver = scene.add(Node::light(Light::directional(
        Rgb::hex(0xe2e8f0),
        0.0,
        vec3(-4.2, 2.8, -2.2),
    )));
    let fill_slate = scene.add(Node::light(Light::directional(
        Rgb::hex(0x64748b),
        0.0,
        vec3(3.8, 2.0, 2.4),
    )));
    let ambient = scene.add(Node::light(Light::hemisphere(0x64748b, 0x0b0d11, 0.0)));

    Lab {
        key,
        rim_silver,
        fill_slate,
        ambient,
        trim_bright,
        trim_slate,
    }
}

/// Updates lighting intensity (0.0 = dramatic wake in dark space, 1.0 = full monochrome studio).
pub fn set_lights(scene: &mut Scene, lab: &Lab, level: f32) {
    scene.background = Background::Transparent;
    scene.fog = None;
    scene.environment = environment(level.max(0.18));
    *scene[lab.key].light_mut().expect("key").intensity_mut() = 3.1 * level + 0.55;
    *scene[lab.rim_silver]
        .light_mut()
        .expect("rim_silver")
        .intensity_mut() = 1.75 * level + 0.5;
    *scene[lab.fill_slate]
        .light_mut()
        .expect("fill_slate")
        .intensity_mut() = 1.15 * level + 0.35;
    *scene[lab.ambient]
        .light_mut()
        .expect("ambient")
        .intensity_mut() = 0.85 * level + 0.28;
    if let Some(m) = scene[lab.trim_bright].material_mut() {
        m.emissive_intensity = 0.5 + 1.0 * level;
    }
    if let Some(m) = scene[lab.trim_slate].material_mut() {
        m.emissive_intensity = 0.45 + 0.9 * level;
    }
}
