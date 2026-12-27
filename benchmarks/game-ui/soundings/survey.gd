# Printed chart features stay in survey space. Only the plotting ink follows
# the call. Keep the coastline, route, labels and hit targets on one transform.
extends RefCounted

const CARBON := Color("142f32")
const LIGHT := Color("f8edce")
const PENCIL := Color("9c2915")
const FAINT := Color("284242aa")
var a
var g
var o: Vector2

func paint(art) -> void:
	a = art
	g = a.g
	o = Vector2((a.w - 1600)*.5, (a.cut - 663)*.5)
	g.chart_paper.position = Vector2.ZERO
	g.chart_paper.size = Vector2(a.w,a.cut)*a.s
	g.chart_paper.material.set_shader_parameter("field",Vector2(a.w,a.cut))
	g.chart_paper.material.set_shader_parameter("origin",o)
	edge()
	soundings()
	rose(o + Vector2(533,161))
	var x: float = o.x + 77
	var y: float = o.y
	a.legend("NORTH COAST    /    14",x+2,y+74,19,3.5,CARBON)
	a.rule(x,y+89,278,FAINT,1.3)
	a.text(a.ROMAN,"Keld Sound",x-3,y+151,56,CARBON)
	a.text(a.ITALIC,"Depths in metres",x+3,y+190,24,CARBON)
	a.text(a.ITALIC,"The Ledges",o.x+753,o.y+153,24,FAINT,.5)
	a.text(a.ITALIC,"Black Skerry",o.x+262,o.y+393,22,FAINT,.5)
	a.text(a.ITALIC,"East Bank",o.x+1394,o.y+284,24,FAINT,.5)
	a.text(a.ITALIC,"Gull Rock",o.x+556,o.y+607,22,FAINT,.5)
	scale_bar(o+Vector2(86,585))
	track()
	for index in 3:
		marker(index)

func edge() -> void:
	for y in [14.0,a.cut-14]:
		a.rule(0,y,a.w,FAINT,1.2)
		for n in range(-ceili(a.w/40),ceili(a.w/40)):
			var x: float = a.w*.5 + n*20
			if n % 2 == 0:
				a.rule(x,y,20,CARBON,4)
			if n % 5 == 0:
				a.line(Vector2(x,y-6),Vector2(x,y+6),FAINT,1)
	for x in [14.0,a.w-14]:
		a.line(Vector2(x,0),Vector2(x,a.cut),FAINT)
		for n in range(1,int(a.cut/20),2):
			a.line(Vector2(x,n*20),Vector2(x,n*20+20),CARBON,4)

func rose(c: Vector2) -> void:
	for r in [65.0,71.0,80.0]:
		g.draw_arc(c,r,0,TAU,144,FAINT,1.2,true)
	for i in 72:
		var d := Vector2.UP.rotated(i*TAU/72)
		a.line(c+d*72,c+d*(81 if i%3 == 0 else 76),CARBON,1.1)
	for i in 8:
		var axis := Vector2.UP.rotated(i*PI/4)
		var p := c+axis*(78 if i%2 == 0 else 48)
		var side := axis.orthogonal()*(9 if i%2 == 0 else 6)
		a.polygon([c,p,c+side],CARBON)
		a.polygon([c,p,c-side],LIGHT)
		a.line(p,c-side,CARBON)
	g.draw_circle(c,5,LIGHT)
	g.draw_circle(c,3,CARBON)
	a.text(a.ROMAN,"N",c.x,c.y-87,22,CARBON,.5)

func scale_bar(p: Vector2) -> void:
	a.text(a.FIGURE,"0",p.x,p.y-10,18,CARBON,.5)
	a.text(a.FIGURE,"1 NM",p.x+159,p.y-10,18,CARBON,1)
	for i in 6:
		a.box(p.x+i*26.5,p.y,26.5,7,CARBON if i%2 == 0 else LIGHT)
	g.draw_rect(Rect2(p, Vector2(159,7)),CARBON,false,1,true)

func soundings() -> void:
	# Whole metres with a smaller low-set tenth. These quiet marks supply
	# scale and grain. Only the labelled route and keel figure decide access.
	var data := [
		[155,322,68],[359,239,52],[422,285,84],[373,365,96],
		[439,424,97],[334,453,44],[380,603,53],[521,362,161],
		[569,262,151],[608,393,127],[656,188,84],[634,474,135],[679,49,32],
		[703,225,106],[789,435,62],[791,572,97],[818,171,93],
		[980,160,74],[1064,140,35],[1205,191,68],[1224,236,57],
		[1243,442,57],[1170,463,67],[1063,442,63],[890,302,63],
		[1252,582,52],[1103,560,86],[959,551,78],[955,609,45],[835,613,68],
		[757,616,87],[1348,222,45],[1324,359,57],[1421,327,46],[1308,455,35],
		[720,467,85],[525,488,57],[916,117,94]]
	for v in data:
		var p := o + Vector2(v[0],v[1])
		var body := str(floori(v[2]/10.0))
		var end: float = a.text(a.FIGURE,body,p.x,p.y,16,FAINT)
		a.text(a.FIGURE,str(v[2]%10),p.x+end+1,p.y+3,12,FAINT)

func track() -> void:
	var path: Array = g.CALLS[g.current].points
	var blocked: bool = g.clearance(g.current) < 0
	for i in range(path.size()-1):
		var start: Vector2 = path[i]+o
		var finish: Vector2 = path[i+1]+o
		var unit := start.direction_to(finish)
		a.line(start,finish,Color("f6ecd7d9"),8)
		if blocked:
			g.draw_dashed_line(start,finish,PENCIL,4.3,16)
		else:
			a.line(start,finish,PENCIL,4.6)
		for j in range(40,int(start.distance_to(finish))-28,40):
			var p := start + j*unit
			var arm := unit.orthogonal()*5
			a.line(p-arm,p+arm,PENCIL,2.0)
		if i:
			g.draw_circle(start,8,PENCIL)
			g.draw_circle(start,4,LIGHT)
	var ship: Vector2 = path[0]+o
	var forward: Vector2 = path[0].direction_to(path[1])
	var side := forward.orthogonal()
	g.draw_circle(ship,28,LIGHT)
	g.draw_circle(ship,28,CARBON,false,2.5,true)
	a.polygon([ship+forward*21,ship-forward*14+side*12,ship-forward*9,ship-forward*14-side*12],CARBON)
	a.text(a.SIGNAL,"RESCUE 7",ship.x,ship.y+58,22,CARBON,.5,"vessel",Color("e8e4c9ed"))

func marker(i: int) -> void:
	var c: Vector2 = o + g.CALLS[i].points.back()
	var selected: bool = i == g.current
	var closed: bool = g.clearance(i) < 0
	var col := Color("862511") if selected else CARBON
	var radius := 19 if selected else 14
	if selected:
		g.draw_circle(c,31,Color("fcf3d566"))
		g.draw_circle(c,32,PENCIL,false,2.3,true)
		for n in 4:
			var axis := Vector2.UP.rotated(n*PI/2)
			a.line(c+axis*25,c+axis*42,PENCIL,2.7)
	g.draw_circle(c,radius,LIGHT)
	g.draw_circle(c,radius,col,false,3.5,true)
	if closed:
		for side in [-1,1]:
			var d := Vector2(6,6*side)
			a.line(c-d,c+d,col,3.6)
	else:
		g.draw_circle(c,8 if selected else 5,col)
	var x := c.x + 49
	var title: String = g.location(i)
	var max_w: float = o.x + 1530 - x
	var px := minf((41 if selected else 35)*a.zoom, max_w*40 / a.measure(a.SIGNAL,title,40))
	var used: float = a.text(a.SIGNAL,title,x,c.y+px*.34,px,col,0,"port%d" % i)
	if closed:
		used += 17 + a.text(a.SIGNAL,"CLOSED",x+used+17,c.y+9,26*a.zoom,CARBON,0,"closed")
	g.chart_paper.material.set_shader_parameter("port%d" % i,
		Vector4(x-o.x, c.y-o.y-px*.44, x-o.x+used, c.y-o.y+px*.44))
	if g.phase == "browse":
		var label: String = title + (", too shallow" if closed else ", review call")
		g.bind("call%d" % i, Rect2((c-Vector2(42,44))*a.s,Vector2(used+99,88)*a.s),label)
