"""Build the browser mesh and render matching posters in Blender 4.3+.

Usage: blender -b -t 8 -P tools/make_product.py -- /absolute/render/output
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

PI = math.pi
TAU = math.tau
ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "public/model"
arguments = sys.argv[sys.argv.index("--") + 1:]
RENDERS = Path(arguments[0]).resolve()
spin = "--spin" in arguments
draft = "--draft" in arguments
export_only = "--export-only" in arguments
selected = set(arguments[arguments.index("--only") + 1].split(",")) if "--only" in arguments else None
RENDERS.mkdir(parents=True, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
randomizer = random.Random(287)


def rgb(hexadecimal):
    channels = [int(hexadecimal[index:index + 2], 16) / 255 for index in (0, 2, 4)]
    linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in channels]
    return (*linear, 1.0)


def material(name, color, roughness, metallic=0, vertices=False, texture=None, bump=None):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    result.diffuse_color = rgb(color)
    nodes = result.node_tree.nodes
    links = result.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = result.diffuse_color
    surface.inputs["Roughness"].default_value = roughness
    surface.inputs["Metallic"].default_value = metallic
    if vertices:
        source = nodes.new("ShaderNodeVertexColor")
        source.layer_name = "IceColor"
        links.new(source.outputs["Color"], surface.inputs["Base Color"])
    if texture:
        image = nodes.new("ShaderNodeTexImage")
        image.name = "Cup artwork"
        image.image = bpy.data.images.load(str(MODEL / texture), check_existing=True)
        links.new(image.outputs["Color"], surface.inputs["Base Color"])
    if bump:
        texture_noise = nodes.new("ShaderNodeTexNoise")
        texture_noise.inputs["Scale"].default_value = bump
        texture_noise.inputs["Detail"].default_value = 3.2
        surface_bump = nodes.new("ShaderNodeBump")
        surface_bump.inputs["Strength"].default_value = 0.36
        surface_bump.inputs["Distance"].default_value = 0.061
        links.new(texture_noise.outputs["Fac"], surface_bump.inputs["Height"])
        links.new(surface_bump.outputs["Normal"], surface.inputs["Normal"])
    return result


def root(name):
    anchor = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(anchor)
    return anchor


def mesh(name, vertices, faces, assigned, parent=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    item = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(item)
    item.data.materials.append(assigned)
    item.parent = parent
    for polygon in item.data.polygons:
        polygon.use_smooth = True
    return item


def lathe(name, profile, assigned, parent, sides=96):
    vertices = []
    faces = []
    for radius, height in profile:
        for index in range(sides):
            angle = -PI * 1.5 + TAU * index / sides
            vertices.append((radius * math.cos(angle), radius * math.sin(angle), height))
    for ring in range(len(profile) - 1):
        for index in range(sides):
            first = ring * sides + index
            adjacent = ring * sides + (index + 1) % sides
            faces.append((first, adjacent, adjacent + sides, first + sides))
    item = mesh(name, vertices, faces, assigned, parent)
    uv_coordinates = item.data.uv_layers.new(name="Wrap")
    minimum = min(height for _, height in profile)
    maximum = max(height for _, height in profile)
    for polygon in item.data.polygons:
        ring, index = divmod(polygon.index, sides)
        bottom = (profile[ring][1] - minimum) / (maximum - minimum)
        top = (profile[ring + 1][1] - minimum) / (maximum - minimum)
        left, right = index / sides, (index + 1) / sides
        for loop_index, uv in zip(polygon.loop_indices, ((left, bottom), (right, bottom), (right, top), (left, top))):
            uv_coordinates.data[loop_index].uv = uv
    return item


def irregular_sphere(name, center, size, assigned, parent, resolution, amount, seed, palette=None, phase=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=resolution, ring_count=max(6, int(resolution * 0.66)), radius=1)
    item = bpy.context.object
    item.name = name
    item.parent = parent
    item.location = center
    item.data.materials.append(assigned)
    shift = Vector((seed * 0.819, seed * 0.407, seed * 1.133))
    colors = item.data.color_attributes.new(name="IceColor", type="FLOAT_COLOR", domain="POINT") if palette else None
    anchors = [rgb(color) for color in palette] if palette else None
    for vertex in item.data.vertices:
        direction = vertex.co.copy()
        coarse = noise.noise_vector(direction * 3.1 + shift, noise_basis="PERLIN_NEW")[0]
        grain = noise.noise_vector(direction * 17.0 + shift, noise_basis="PERLIN_NEW")[1]
        fine = noise.noise_vector(direction * 39.0 + shift, noise_basis="PERLIN_NEW")[2]
        angle = math.atan2(direction.y, direction.x)
        ridge = math.sin(angle * 2 + direction.z * 16 + coarse * 2 + phase)
        surface = 1 + amount * (0.75 * coarse + 0.19 * grain + 0.10 * fine + 0.14 * ridge)
        vertex.co = [
            direction.x * size[0] * surface,
            direction.y * size[1] * surface,
            direction.z * size[2] * surface,
        ]
        if colors:
            level = 0.49 + coarse * 0.29 + grain * 0.28 + fine * 0.15 + 0.08 * ridge
            level = max(0, min(0.999, level))
            scaled = level * (len(anchors) - 1)
            index = int(scaled)
            blend = scaled - index
            colors.data[vertex.index].color = [
                anchors[index][channel] * (1 - blend) + anchors[index + 1][channel] * blend
                for channel in range(4)
            ]
    for polygon in item.data.polygons:
        polygon.use_smooth = True
    return item


def combine(parts, name):
    if len(parts) == 1:
        parts[0].name = name
        return parts[0]
    bpy.ops.object.select_all(action="DESELECT")
    for piece in parts:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    result = bpy.context.object
    result.name = name
    return result


def coat_scoop(name, tone):
    finish = material(name, tone, .69)
    nodes = finish.node_tree.nodes
    links = finish.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Subsurface Weight"].default_value = .068
    surface.inputs["Subsurface Radius"].default_value = (.62, .34, .19)
    surface.inputs["Subsurface Scale"].default_value = .087
    textures = ROOT / "tools/food-textures"
    color_map = nodes.new("ShaderNodeTexImage")
    color_map.image = bpy.data.images.load(str(textures / f"{name}.jpg"), check_existing=True)
    color_map.interpolation = "Linear"
    links.new(color_map.outputs["Color"], surface.inputs["Base Color"])

    relief = nodes.new("ShaderNodeTexImage")
    relief.image = bpy.data.images.load(str(textures / "scoop-normal.jpg"), check_existing=True)
    relief.image.colorspace_settings.name = "Non-Color"
    relief.interpolation = "Linear"
    tangent = nodes.new("ShaderNodeNormalMap")
    tangent.inputs["Strength"].default_value = .37
    links.new(relief.outputs["Color"], tangent.inputs["Color"])
    links.new(tangent.outputs["Normal"], surface.inputs["Normal"])
    return finish


def paint_grain(item, palette, seed, frequency=34):
    colors = item.data.color_attributes.new(name="IceColor", type="FLOAT_COLOR", domain="POINT")
    base, light = map(rgb, palette)
    shift = Vector((seed*.83, seed*.67, seed*1.07))
    for vertex in item.data.vertices:
        field = noise.noise_vector(vertex.co * frequency + shift)
        grain = max(0, min(1, .57 + field[1] * .5 + field[2] * .3))
        colors.data[vertex.index].color = [(1-grain)*a + grain*b for a, b in zip(base, light)]


class SculptedScoop:
    """One continuous disher-cut shape with repeatable attachment coordinates."""

    def __init__(self, name, finish, seed, parent):
        self.center = Vector((-.04, .016, 1.90))
        self.scale = Vector((.858, .821, .805))
        self.shift = Vector((seed * .872, seed * .238, seed * .619))
        self.sweep = Vector((-.39 - .08 * math.sin(seed), .17, .89)).normalized()
        self.phase = seed * .37
        bpy.ops.mesh.primitive_uv_sphere_add(segments=136, ring_count=90, radius=1)
        item = bpy.context.object
        item.name = f"Scooped {name}"
        item.parent = parent
        item.data.materials.append(finish)
        for vertex in item.data.vertices:
            vertex.co = self.point(vertex.co)
        for polygon in item.data.polygons:
            polygon.use_smooth = True

    def point(self, direction, embed=0):
        vector = Vector(direction).normalized()
        coarse = noise.noise_vector(vector * 2.65 + self.shift)[0]
        medium = noise.noise_vector(vector * 7.4 + self.shift)[1]
        small = noise.noise_vector(vector * 26 + self.shift)[2]
        pores = noise.noise_vector(vector * 61 + self.shift)[0]
        azimuth = math.atan2(vector.y, vector.x)
        sweep = vector.dot(self.sweep) * 2.45 + .13 * medium + .14 * math.sin(azimuth * 2 + self.phase)
        groove = (sweep + self.phase) % 1
        lip = math.exp(-((groove-.24)*10.2)**2)
        cut = math.exp(-((groove-.47)*8.0)**2)
        chipped = (0.58 + .40 * medium) * lip
        skirting = math.exp(-((vector.z + .54)*4.7)**2) * (medium * .026 + small * .017)
        factor = 1 + .085 * coarse + .046 * medium + .012 * small + .005 * pores + .064 * chipped - .037 * cut + skirting
        return self.center + Vector([v * s for v,s in zip(vector, self.scale)]) * (factor - embed)


def rounded_profile(width, height, radius, divisions=10):
    points = []
    for corner in range(4):
        turn = corner * PI / 2
        cx = math.copysign(width*.5-radius, math.cos(turn + PI/4))
        cz = math.copysign(height*.5-radius, math.sin(turn + PI/4))
        for step in range(divisions+1):
            angle = turn + (step / divisions) * PI/2
            points.append((cx + radius * math.cos(angle), cz + radius * math.sin(angle)))
    return points


def loft(name, cross_section, length, material, parent, ripple=0, broken=0, inset=None):
    rings = 24
    sides = len(cross_section)
    vertices, faces = [], []
    for index in range(rings + 1):
        along = index / rings
        taper = 1 - .085 * max(0, (along - .88) / .12) ** 1.5
        for x, z in cross_section:
            edge = noise.noise_vector(Vector((x*56, z*44, 9.7)))[1]
            grain = noise.noise_vector(Vector((x*17, along*36, z*55)))[0]
            wave = 1 + ripple * math.sin(along*TAU*5 + .7*math.sin(x*11))
            y = along * length + broken * edge * (1-along)**8
            vertices.append((x * taper * wave + grain * .002, y, z * taper * wave + grain * .002))
    for ring in range(rings):
        for k in range(sides):
            a = ring*sides + k
            b = ring*sides + (k+1) % sides
            faces.append((a, a+sides, b+sides, b))
    faces.append(tuple(reversed(range(rings*sides, (rings+1)*sides))))
    if inset:
        inner = len(vertices)
        for x, z in inset:
            edge = noise.noise_vector(Vector((x*56, z*44, 9.7)))[1]
            vertices.append((x, .037 + broken * edge, z))
        for k in range(sides):
            right = (k+1) % sides
            faces.append((k, right, inner+right, inner+k))
    else:
        faces.append(tuple(range(sides)))
    return mesh(name, vertices, faces, material, parent)


def broken_filling(name, width, low, high, material, parent, seed):
    vertices, faces = [], []
    columns, rows = 27, 12
    for row in range(rows+1):
        v = row / rows
        for col in range(columns+1):
            u = col / columns
            x = (u - .5) * width
            edge = noise.noise_vector(Vector((x*21, v*8, seed)))[1]
            detail = noise.noise_vector(Vector((x*58, v*5.7, seed+3)))[2]
            z = low + (high-low)*v + math.sin(u*PI)*(.012*edge + .005*detail)
            y = .029 + .023*edge + .014*detail
            vertices.append((x,y,z))
    for row in range(rows):
        for col in range(columns):
            a = row*(columns+1)+col
            faces.append((a, a+1, a+columns+2, a+columns+1))
    return mesh(name, vertices, faces, material, parent)


def bar_segment(center, scale, parent, angle):
    holder = root("Broken chocolate finger")
    holder.parent = parent
    holder.location = center
    holder.rotation_euler = angle
    holder.scale = (scale,)*3
    chocolate_skin = loft("Rippled chocolate shell", rounded_profile(.392,.310,.052), .808, chocolate, holder,
                          ripple=.029, broken=.041, inset=rounded_profile(.344,.260,.029))
    paint_grain(chocolate_skin, ("402216","623725"), 8, frequency=25)
    shortbread = broken_filling("Porous biscuit fracture", .349, -.123, .018, crumb_core, holder, 47)
    paint_grain(shortbread, ("90603a","d4a975"), 19)
    caramel_face = broken_filling("Chewy caramel fracture", .349, .014, .125, caramel, holder, 47)
    paint_grain(caramel_face, ("864519","bc702d"), 7, frequency=20)


def speculoos(center, scale, parent, angle):
    holder = root("Pressed caramelised biscuit")
    holder.parent = parent
    holder.location = center
    holder.rotation_euler = angle
    holder.scale = (scale,)*3
    outline = [
        (x*(1+.017*math.sin(z*75)), z*(1+.013*math.sin(x*85)))
        for x,z in rounded_profile(.424, .645, .059)
    ]
    cracker = loft("Caramelised biscuit edge", outline, .097, biscuit, holder, ripple=.01, broken=.018)
    paint_grain(cracker, ("7b3f1d","c17b46"), 23)
    track = rounded_profile(.337, .555, .048, 6)
    dots = []
    for index, (x,z) in enumerate(track):
        if index % 2 == 0:
            dots.append(irregular_sphere("Pressed marking", (x,-.013,z), (.014,.009,.014),
                                         biscuit, holder, 8,.1,index,CRUMB_COLORS))
    combine(dots, "Pressed biscuit markings")


def sandwich(center, scale, parent):
    holder = root("Broken cream sandwich")
    holder.parent = parent
    holder.location = center
    holder.rotation_euler = (1.22,-.47,-.25)
    holder.scale = (scale,)*3
    points = []
    for index in range(78):
        angle = -.29*PI + index/77 * 1.63*PI
        rim = .223 * (1 + .022*math.sin(angle*43))
        points.append((rim*math.cos(angle), rim*math.sin(angle)))
    for height, size, chosen, palette, name in (
        (0, .95, vanilla, ("d7c3a5","f4e4cc"), "Cream filling"),
        (-.041, 1, cocoa, ("211519","4a332d"), "Lower cocoa wafer"),
        (.041, 1, cocoa, ("241818","503830"), "Stamped cocoa wafer"),
    ):
        depth = .017 if chosen == vanilla else .021
        vertices = [(x*size,y*size,height+z) for z in (-depth,depth) for x,y in points]
        n = len(points)
        faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
        faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        part = mesh(name, vertices, faces, chosen, holder)
        for face in part.data.polygons[:2]:
            face.use_smooth = False
        paint_grain(part, palette, 27)
    relief = []
    for index in range(24):
        angle = -.27*PI + (1.58*PI)*index/24
        x, y = .168*math.cos(angle), .168*math.sin(angle)
        relief.append(irregular_sphere("Wafer embossing", (x,y,.063), (.019,.014,.007), cocoa, holder,
                                       8,.12,index,COCOA_COLORS))
    combine(relief, "Biscuit embossing")


def berry(name, center, radius, parent, finish, palette, seed):
    drupes = []
    for index in range(32):
        z = 1-2*(index+.5)/32
        radial = math.sqrt(1-z*z)
        angle = index * 2.399963
        axis = Vector((math.cos(angle)*radial, math.sin(angle)*radial,z))
        bead = radius * randomizer.uniform(.258,.331)
        stagger = radius * randomizer.uniform(.68,.75)
        point = Vector(center) + Vector((axis.x,axis.y,axis.z*.91))*stagger
        drupes.append(irregular_sphere(name, point, (bead,bead,bead*1.045), finish, parent, 13,.08,seed+index,palette))
    return combine(drupes, name)


def blueberry(center, radius, parent, seed):
    center = Vector(center)
    irregular_sphere("Blueberry with bloom", center, (radius,radius,radius*.91),
                     fruit_blue,parent,41,.043,seed,BLUE_COLORS)
    calyx = center + Vector((.016, -.032, radius*.88))
    petals = []
    for i in range(10):
        angle = TAU*i/10
        spread = radius * (.29 if i % 2 == 0 else .13)
        petals.append(tuple(calyx + Vector((math.cos(angle)*spread,math.sin(angle)*spread,.009))))
    vertices = [tuple(calyx+Vector((0,0,.001)))] + petals
    mesh("Blueberry calyx",vertices,[(0, i+1, (i+1)%10+1) for i in range(10)],fruit_calyx,parent)


def scatter(name, scoop, parent, finish, palette, count, seed, limits):
    bits = []
    for index in range(count):
        azimuth = randomizer.uniform(-PI,PI)
        z = randomizer.uniform(-.55,.94)
        side = math.sqrt(1-z*z)
        outward = Vector((side*math.cos(azimuth), side*math.sin(azimuth), z))
        radius = randomizer.uniform(*limits)
        point = scoop.point(outward, radius*.42)
        size = (radius, radius*randomizer.uniform(.63,1.14), radius*randomizer.uniform(.45,.87))
        bits.append(irregular_sphere(name, point, size, finish, parent, 10,.53,seed+index,palette))
    combine(bits, name)


def lentil(name, point, direction, radius, finish, parent, index):
    gem = irregular_sphere(name,point,(radius,radius*.94,radius*.36),finish,parent,32,.027,86+index)
    gem.rotation_euler = Vector(direction).to_track_quat("Z","Y").to_euler()
    return gem


assembly = root("Leanice")
mix_ids = ("lotus", "cookies", "smarties", "berries", "twix")
scoops = {name: root(f"Mix-{name}") for name in mix_ids}
floating = {name: root(f"Air-{name}") for name in mix_ids}
for container in (*scoops.values(), *floating.values()):
    container.parent = assembly

wrap = material("Wrap", "181414", .54, texture="lotus-label.jpg")
paper_edge = material("Rolled paper rim", "d0bfae", .48)
heel = material("Cup lip", "221b1a", .53)
lathe("Wrap", [(.698,.10),(.728,.15),(.944,1.37),(.962,1.46)], wrap, assembly)
lathe("Base", [(.001,.076),(.674,.076),(.719,.086),(.733,.109),(.737,.145),(.724,.172)], heel, assembly)
lathe("Top Rim", [(.944,1.426),(.974,1.430),(.998,1.451),(1.008,1.485),(1.003,1.515),
                   (.985,1.535),(.958,1.539),(.936,1.520),(.931,1.488),(.941,1.458),(.944,1.426)],
      paper_edge, assembly)

biscuit = material("Caramelised biscuit", "a75f2f", .81, vertices=True, bump=55)
crumb_core = material("Shortbread", "d1a477", .79, vertices=True, bump=75)
cocoa = material("Cocoa wafer", "31211f", .80, vertices=True, bump=54)
vanilla = material("Cookie filling", "e9d9be", .60, vertices=True)
chocolate = material("Milk chocolate shell", "613525", .37, vertices=True, bump=38)
caramel = material("Caramel filling", "ab642a", .29, vertices=True, bump=33)
fruit_red = material("Raspberry", "b0284e", .40, vertices=True, bump=83)
fruit_blue = material("Blueberry bloom", "34405a", .56, vertices=True, bump=68)
fruit_black = material("Blackberry", "341733", .35, vertices=True, bump=71)
fruit_calyx = material("Blueberry calyx", "141930", .68)

CRUMB_COLORS = ("7f401c","a65c32","c9844a")
COCOA_COLORS = ("261918","42312d","5e4338")
CHOCOLATE_COLORS = ("3a1e16","603627","865440")
RED_COLORS = ("742037","aa2246","d24765")
BLUE_COLORS = ("17243d","3d5072","657998")
BLACK_COLORS = ("1d1023","3c213a","693858")
names = ("d4ab83","e7dac9","ecdec8","dea3af","d5b692")
sculpted = {
    name: SculptedScoop(name, coat_scoop(name,color), 9+i*11, scoops[name])
    for i,(name,color) in enumerate(zip(mix_ids,names))
}

lotus = scoops["lotus"]
speculoos((.46,.11,2.63),1.06,lotus,(-.21,.39,.16))
speculoos((.32,-.57,1.93),.46,lotus,(.46,-.37,-.65))
scatter("Biscuit crumbs",sculpted["lotus"],lotus,biscuit,CRUMB_COLORS,72,15,(.012,.053))

cookies = scoops["cookies"]
sandwich((.43,.12,2.62),1.20,cookies)
sandwich((.38,-.53,2.08),.63,cookies)
scatter("Broken cocoa crumbs",sculpted["cookies"],cookies,cocoa,COCOA_COLORS,116,28,(.014,.062))

smarties = scoops["smarties"]
shells = [material(name,color,.29) for name,color in (
    ("Cherry shell","c73848"),("Blue shell","3585be"),("Pink shell","d96f91"),
    ("Orange shell","d87c27"),("Yellow shell","daba37"),("Green shell","69a258"),
)]
candy_angles = [(-.42,-.67,.72),(-.26,-.94,.17),(.39,-.93,.22),(.31,-.61,.87),(.59,-.54,.69),
                (.79,-.37,.5),(-.63,-.72,-.08),(.10,-1,.54),(-.53,.45,.7),(.52,.64,.6),
                (-.80,.48,.22),(.27,.94,.36),(.27,-.97,-.21),(-.24,-.88,-.35),(-.34,.25,.94),(.78,.15,.52)]
for index, outward in enumerate(candy_angles):
    position = sculpted["smarties"].point(outward,.017)
    lentil("Candy-coated chocolate lens",position,outward,.095+.027*(index%3==0),shells[index%6],smarties,index)
scatter("Tiny chocolate flakes",sculpted["smarties"],smarties,chocolate,CHOCOLATE_COLORS,27,67,(.010,.024))

berries = scoops["berries"]
berry("Fresh raspberry",(-.48,-.43,2.42),.184,berries,fruit_red,RED_COLORS,28)
berry("Blackberry",(.28,.29,2.57),.171,berries,fruit_black,BLACK_COLORS,23)
berry("Raspberry half",(.49,.42,2.21),.122,berries,fruit_red,RED_COLORS,64)
blueberry((.48,-.45,2.39),.128,berries,31)
blueberry((.57,-.31,2.28),.095,berries,16)
blueberry((-.25,.61,2.25),.112,berries,14)
scatter("Crushed berries",sculpted["berries"],berries,fruit_red,RED_COLORS,49,44,(.011,.035))

twix = scoops["twix"]
bar_segment((.29,-.56,2.50),1.04,twix,(.40,-.17,-.53))
bar_segment((.34,-.76,1.98),.50,twix,(.49,.44,-.68))
scatter("Chocolate and biscuit flakes",sculpted["twix"],twix,chocolate,CHOCOLATE_COLORS,58,21,(.013,.044))

# The same pieces sit close to the scoop at rest and lift with the entrance motion.
for name, finish, palette in (
    ("lotus",biscuit,CRUMB_COLORS),("cookies",cocoa,COCOA_COLORS),
    ("smarties",chocolate,CHOCOLATE_COLORS),("berries",fruit_red,RED_COLORS),("twix",crumb_core,CRUMB_COLORS),
):
    for i, axis in enumerate(((.78,-.43,-.42),(.61,-.56,.35),(-.87,-.30,-.12))):
        point = sculpted[name].point(axis,.006)
        irregular_sphere("Loose topping",point,(.032,.022,.024),finish,floating[name],14,.39,42+i,palette)

# Export only product geometry. Three.js supplies the light and the camera.
if not spin and not draft:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(RENDERS / "leanice-raw.glb"), export_format="GLB", use_selection=True,
        export_image_format="AUTO", export_vertex_color="MATERIAL", export_yup=True, export_tangents=True,
    )


if export_only:
    sys.exit(0)


def point_at(item, target):
    item.rotation_euler = (Vector(target) - item.location).to_track_quat("-Z", "Y").to_euler()


def area(name, position, target, strength, size, color):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.energy = strength
    lamp.shape = "DISK"
    lamp.size = size
    lamp.color = color
    item = bpy.data.objects.new(name, lamp)
    bpy.context.collection.objects.link(item)
    item.location = position
    point_at(item, target)
    return lamp


camera_data = bpy.data.cameras.new("Product camera")
camera_data.type = "ORTHO"
camera_data.ortho_scale = 3.76
camera = bpy.data.objects.new("Product camera", camera_data)
bpy.context.collection.objects.link(camera)
camera.location = (.45, -7.5, 3.12)
point_at(camera, (0, 0, 1.48))

area("Key", (-3.7, -4.4, 5.1), (0, 0, 1.5), 670, 3.3, (1, .93, .86))
edge = area("Rim", (3.4, 1.1, 4.4), (0, 0, 1.5), 415, 2.4, (1, .65, .4))
area("Front bounce", (1.3, -4.2, 2.1), (0, 0, 1.25), 175, 3.5, (.84, .89, 1))
area("Top softbox", (-.2, .9, 5.0), (0, 0, 1.4), 235, 2.8, (1, .87, .76))

scene = bpy.context.scene
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 12 if draft else (20 if spin else 80)
scene.cycles.use_denoising = False
scene.world.color = (.18, .18, .18)
scene.render.resolution_x = 480 if spin or draft else 960
scene.render.resolution_y = scene.render.resolution_x
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"


def show(group, enabled):
    for item in group.children_recursive:
        item.hide_render = not enabled


edge_colors = {
    "lotus": (1, .76, .49), "cookies": (.9, .94, 1), "smarties": (.85, .72, 1),
    "berries": (1, .66, .81), "twix": (1, .81, .61),
}
for variant_name in mix_ids:
    if selected and variant_name not in selected:
        continue
    for name in mix_ids:
        show(scoops[name], name == variant_name)
        show(floating[name], name == variant_name)
    wrap.node_tree.nodes["Cup artwork"].image = bpy.data.images.load(str(MODEL / f"{variant_name}-label.jpg"), check_existing=True)
    edge.color = edge_colors[variant_name]
    angles = range(24) if spin else range(1)
    for index in angles:
        assembly.rotation_euler.z = TAU * index / 24
        name = f"{variant_name}-{index:02d}" if spin else variant_name
        scene.render.filepath = str(RENDERS / f"{name}.png")
        bpy.ops.render.render(write_still=True)
