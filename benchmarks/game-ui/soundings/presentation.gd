# Draw in chart units, then measure the same final pixels for the replay.
extends RefCounted

const ROMAN := preload("res://fonts/librecaslontext/LibreCaslonText[wght].ttf")
const ITALIC := preload("res://fonts/librecaslontext/LibreCaslonText-Italic[wght].ttf")
const SIGNAL := preload("res://fonts/barlowcondensed/BarlowCondensed-SemiBold.ttf")
const FIGURE := preload("res://fonts/ibmplexmono/IBMPlexMono-Medium.ttf")
const COAST := preload("res://coast.png")
const Survey := preload("res://survey.gd")
const IVORY := Color("f6edda")
const MIST := Color("bfcac5")
const AMBER := Color("ff9a50")
const INK := Color("112226")
const RULE := Color("aec2b65c")
var g
var w: float
var h: float
var s: float
var left: float
var right: float
var zoom: float
var cut: float
var survey = Survey.new()

func paint(owner) -> void:
	g = owner
	s = minf(g.size.x / 1600.0, g.size.y / 900.0)
	w = g.size.x / s
	h = g.size.y / s
	left = 84.0 + (w - 1600.0) * 0.5
	right = w - left
	zoom = 1.25 if g.large else 1.0
	cut = h - (268 if g.large else 237)
	g.draw_set_transform(Vector2.ZERO, 0, Vector2(s, s))
	g.chart_paper.visible = g.mode == "chart" and g.phase not in ["pilot", "safe"]
	if g.chart_paper.visible:
		survey.paint(self)
		instruments()
	else:
		sea()
		if g.phase == "pilot" or g.phase == "safe":
			helm()
		else:
			radio()
	footer()

func box(x: float, y: float, dx: float, dy: float, c: Color) -> void:
	g.draw_rect(Rect2(x,y,dx,dy), c)

func line(a: Vector2, b: Vector2, c: Color, weight := 1.0) -> void:
	g.draw_line(a,b,c,weight,true)

func rule(x: float, y: float, length: float, c := RULE, weight := 1.0) -> void:
	line(Vector2(x,y),Vector2(x+length,y),c,weight)

func polygon(points: Array, c: Color) -> void:
	g.draw_colored_polygon(PackedVector2Array(points), c)

func measure(font: Font, label: String, px: float) -> float:
	return font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,roundi(px)).x

# y is the baseline. Anchor is 0 for flush left, 0.5 for centred, 1 for right.
func text(font: Font, label: String, x: float, y: float, px: float, c: Color,
		anchor := 0.0, name := "", halo := Color.TRANSPARENT) -> float:
	var n := roundi(px)
	var width := measure(font,label,n)
	var p := Vector2(x - width*anchor,y).round()
	if halo.a > 0:
		g.draw_string_outline(font,p,label,HORIZONTAL_ALIGNMENT_LEFT,-1,n,5,halo)
	if name.is_empty() or g.proof == "final":
		g.draw_string(font,p,label,HORIZONTAL_ALIGNMENT_LEFT,-1,n,c)
	if not name.is_empty():
		if g.proof == "mask":
			g.glyphs.append([font,p,label,n])
		var b := Rect2(p.x,p.y - font.get_ascent(n),width,font.get_height(n))
		if b.position.x < -0.5 or b.position.y < -0.5 or b.end.x > w + .5 or b.end.y > h + .5:
			g.layout_issues.append("Outside viewport: " + label)
		g.text_bounds[name] = [label,b.position.x*s,b.position.y*s,b.size.x*s,b.size.y*s,c.to_html()]
	return width

# Use measured spacing for short engraved labels in this Latin-only sample.
func legend(label: String, x: float, y: float, px: float, spacing: float, c: Color, name := "") -> float:
	var at := x
	for ch in label:
		at += text(SIGNAL,ch,at,y,px,c,0,name) + spacing
	if not name.is_empty():
		var b: Array = g.text_bounds[name]
		b[0] = label
		b[1] = x*s
		b[3] = (at-spacing-x)*s
	return at - spacing

func shade(rect: Rect2, a: Color, b: Color, vertical: bool) -> void:
	var points := PackedVector2Array([rect.position,Vector2(rect.end.x,rect.position.y),
		rect.end,Vector2(rect.position.x,rect.end.y)])
	g.draw_polygon(points,PackedColorArray([a,a,b,b] if vertical else [a,b,b,a]))

func sea() -> void:
	var k := maxf(w / COAST.get_width(), h / COAST.get_height())
	var extent := COAST.get_size() * k
	if g.whitewater:
		box(0,0,w,h,Color.WHITE)
	else:
		g.draw_texture_rect(COAST,Rect2((Vector2(w,h)-extent)*Vector2(.72,.43),extent),false)
	var break_at := left + (746 if g.large else 658)
	shade(Rect2(0,0,break_at,h),Color("071315df"),Color("071315c5"),false)
	shade(Rect2(break_at,0,320,h),Color("071315c5"),Color("07131500"),false)
	shade(Rect2(0,h-259,w,259),Color("08141a00"),Color("060f11ff"),true)
	shade(Rect2(0,h-108,w,108),Color("050e1100"),Color("071112d2"),true)

func depth_phrase() -> String:
	var delta: float = g.clearance(g.current)
	return "%.1f m %s" % [absf(delta), "short" if delta < 0 else "clear"]

func heading() -> String:
	if g.phase == "denied":
		return "Too shallow"
	if g.phase == "review":
		return "Set course?"
	return g.location(g.current)

func detail() -> String:
	var entry = g.CALLS[g.current]
	if g.phase == "denied":
		return "Depth %.1f m   /   Draft %.1f m" % [entry.depth, g.DRAFT]
	if g.phase == "review":
		return g.location(g.current) + "   /   " + entry.vessel
	return entry.vessel + "   /   " + entry.issue

func eta() -> int:
	return roundi(g.remaining(g.current) * 3.0)

func instruments() -> void:
	box(0,cut,w,h-cut,INK)
	box(0,cut,w,3,Color("071818"))
	var base := cut + 77 + (8 if g.large else 0)
	var title := heading()
	var font_size := minf(52.0 * zoom, 590 * 52 / measure(ROMAN,title,52))
	text(ROMAN,title,left,base,font_size,AMBER if g.phase == "denied" else IVORY,0,"heading")
	text(SIGNAL,detail(),left+2,base+46*zoom,28*zoom,MIST,0,"detail")
	var values := ["%.1f NM" % g.remaining(g.current), "%d min" % eta(), depth_phrase()]
	var labels := ["RANGE", "AT 20 KN", "KEEL"]
	for i in 3:
		var x: float = left + [665,910,1155][i]
		legend(labels[i],x,base-18,20*zoom,3,MIST,"label%d" % i)
		text(FIGURE,values[i],x,base+39*zoom,33*zoom,AMBER if i == 2 else IVORY,0,"fact%d" % i)

func mast(caption: String) -> void:
	var pos := Vector2(left+19,91)
	g.draw_circle(pos,4.5,AMBER)
	for i in 2:
		for angle in [0.0, PI]:
			g.draw_arc(pos,12+i*8,angle-.85,angle+.85,19,AMBER,2.7,true)
	legend(caption,left+58,99,22*zoom,3.5,AMBER,"station")

func radio() -> void:
	mast("COAST RADIO   /   CH 16")
	text(ROMAN,"Distress calls",left-2,211,80*zoom,IVORY,0,"title")
	var top := 264 + (10 if g.large else 0)
	var pitch := 94.0 * (1.065 if g.large else 1.0)
	var width := 641.0 if not g.large else 728.0
	var middle: float = (h - 900)*.42
	top += roundi(middle)
	rule(left,top,width)
	for i in 3:
		var y: float = top + (i + .5)*pitch
		var selected: bool = g.current == i
		var closed: bool = g.clearance(i) < 0
		if selected:
			polygon([Vector2(left,y-10),Vector2(left+15,y),Vector2(left,y+10)],AMBER)
		var col := IVORY if selected else MIST
		text(FIGURE,g.CALLS[i].clock,left+34,y+9,24*zoom,AMBER if selected else MIST,0,"clock%d" % i)
		var x := left + 157*zoom
		var title: String = g.location(i)
		var font_size := minf(48.0 * zoom,(width - 164*zoom - (101*zoom if closed else 5)) * 48 / measure(SIGNAL,title,48))
		text(SIGNAL,title,x,y+font_size*.34,font_size,col,0,"name%d" % i)
		if closed:
			text(SIGNAL,"CLOSED",left+width,y+9,26*zoom,MIST,1,"closed")
		rule(left,y+pitch*.5,width)
		if g.phase == "browse":
			var desc := "%s, %s, %s" % [title,g.CALLS[i].vessel,g.CALLS[i].issue]
			g.bind("call%d" % i,Rect2(Vector2(left,y-pitch*.5)*s,Vector2(width,pitch)*s),
				desc + (", too shallow" if closed else ""))
	var baseline := top + 3*pitch + 82
	var summary := detail() if g.phase == "browse" else heading()
	var small := "%.1f NM    /    %d min    /    %s" % [g.remaining(g.current), eta(), depth_phrase()]
	if g.phase == "denied":
		small = detail() + "   /   " + depth_phrase()
	var px := minf(38*zoom,width*38/measure(ITALIC,summary,38))
	text(ITALIC,summary,left,baseline,px,IVORY if g.phase == "browse" else AMBER,0,"detail")
	text(FIGURE,small,left,baseline+55*zoom,minf(25*zoom,(width+35)*25/measure(FIGURE,small,25)),IVORY,0,"cost")

func helm() -> void:
	var x := left
	var col := AMBER if g.warning else IVORY
	if g.phase == "safe":
		mast("RESCUE COMPLETE")
		text(ROMAN,"Crew aboard",x,h*.47,77*zoom,IVORY,0,"result")
		text(ITALIC,g.location(g.current),x+2,h*.47+74*zoom,44*zoom,AMBER,0,"arrival")
		return
	var course: int = g.target()
	var diff := posmod(course-g.helm+180,360) - 180
	var loc: String = g.location(g.current)
	legend("LEG  %02d  /  %02d" % [g.leg+1,g.CALLS[g.current].points.size()-1],x,94,22*zoom,3,AMBER,"leg")
	text(ROMAN,loc,x,175,minf(56*zoom,630*56/measure(ROMAN,loc,56)),IVORY,0,"location")
	text(FIGURE,"%.1f NM    /    COURSE %03d°" % [g.remaining(g.current,g.leg),course],
		x,235,25*zoom,MIST,0,"range")
	var mid := x + 266
	var y := 379.0
	for tick in range(-7,8):
		var bearing := posmod(g.helm + 5*tick,360)
		var dx := mid+tick*37
		var height := 13 if bearing%10 else 25
		line(Vector2(dx,y),Vector2(dx,y-height),AMBER if bearing == course else IVORY,2.5)
		if bearing%20 == 0:
			text(FIGURE,"%03d" % bearing,dx,y-42,22*zoom,MIST,.5)
		if bearing == course:
			polygon([Vector2(dx-9,y+19),Vector2(dx,y+4),Vector2(dx+9,y+19)],AMBER)
	rule(x,y,532,IVORY,1.6)
	line(Vector2(mid,y-33),Vector2(mid,y+37),AMBER,3.4)
	text(FIGURE,"%03d°" % g.helm,mid,y+130*zoom,85*zoom,IVORY,.5,"bearing")
	var order := "On course" if diff == 0 else "%d° to %s" % [absi(diff),"port" if diff < 0 else "starboard"]
	if g.warning:
		order = "Off course   /   " + order
	text(SIGNAL,order,mid,y+201*zoom,36*zoom,col,.5,"order")

func footer() -> void:
	var y := h - (57 if g.large else 51)
	var x := left
	rule(left,y-42*zoom,right-left,RULE,1.3)
	if g.phase in ["browse","pilot"]:
		x = prompt("prev",x,y,"UP" if g.phase == "browse" else "LEFT","")
		x = prompt("next",x+7,y,"DOWN" if g.phase == "browse" else "RIGHT",
			"Select" if g.phase == "browse" else "Steer") + 48
	if g.phase == "browse":
		x = prompt("change",x,y,"Y" if g.input_kind == "pad" else "TAB",
			"Radio" if g.mode == "chart" else "Chart") + 48
	elif g.phase in ["review","pilot"]:
		x = prompt("back",x,y,"B" if g.input_kind == "pad" else "ESC",
			"Back" if g.phase == "review" else "Recall") + 48
	prompt("size",x,y,"X" if g.input_kind == "pad" else "F","Default type" if g.large else "Large type")
	var caption: String = {"browse":"Review call","review":"Depart","denied":"Back to calls",
		"pilot":"Advance","safe":"Return to calls"}[g.phase]
	prompt("confirm",right,y,"A" if g.input_kind == "pad" else "ENTER",caption,true)

func prompt(id: String, x: float, y: float, key: String, label: String, last := false) -> float:
	var arrow := key in ["UP","DOWN","LEFT","RIGHT"]
	var pad: bool = g.input_kind == "pad"
	var color := AMBER if last or g.hover_id == id else IVORY
	var small := s < .72
	var size_px := (32 if small else 27) if pad else (29 if small else 22)
	var tile := (46 if small else 39)*zoom
	var key_w := maxf(tile,measure(SIGNAL,key,size_px*zoom)+21*zoom) if not (arrow or pad) else tile
	var key_h := (40 if small else 34)*zoom
	var word := 14*zoom + measure(SIGNAL,label,28*zoom) if not label.is_empty() else 0.0
	var extent := word + key_w
	if last:
		x -= extent
	var mid := Vector2(x+key_w*.5,y)
	if g.hover_id == id:
		rule(x,y+28*zoom,extent,AMBER,2.3)
	if pad and not arrow:
		g.draw_circle(mid,key_w*.5,color,false,2.0,true)
	else:
		g.draw_rect(Rect2(x,y-key_h*.5,key_w,key_h),color,false,1.9,true)
	if arrow:
		var unit: Vector2 = {"UP":Vector2.UP,"DOWN":Vector2.DOWN,"LEFT":Vector2.LEFT,"RIGHT":Vector2.RIGHT}[key]
		var a := mid+unit*8*zoom
		line(a,mid-unit*8*zoom,color,2.4)
		for side in [-1,1]:
			line(a,a-unit*7*zoom+unit.orthogonal()*7*zoom*side,color,2.4)
	else:
		text(SIGNAL,key,mid.x,y+size_px*.35*zoom,size_px*zoom,color,.5,"key"+id)
	if word:
		text(SIGNAL,label,x+key_w+14*zoom,y+10*zoom,28*zoom,color,0,"prompt"+id)
	var accessible := label
	if id == "prev":
		accessible = "Previous call" if g.phase == "browse" else "Turn to port"
	if id == "next":
		accessible = "Next call" if g.phase == "browse" else "Turn to starboard"
	g.bind(id,Rect2(Vector2(x-3,y-29*zoom)*s,Vector2(extent+6,58*zoom)*s),accessible)
	return x+extent
