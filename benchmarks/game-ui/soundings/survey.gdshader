shader_type canvas_item;
render_mode unshaded;

// A continuous fictional survey, with no downloaded map or terrain data.
// The frame is measured in the same coordinates as the route drawing.
uniform vec2 field;
uniform vec2 origin;
uniform vec4 port0;
uniform vec4 port1;
uniform vec4 port2;

float reserve(vec2 p, vec4 bounds) {
	vec2 outside = max(max(bounds.xy - p, p - bounds.zw), vec2(0.));
	return 1. - smoothstep(0., 22., length(outside));
}

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.11369,.13787));
	p3 += dot(p3,p3.yzx + 19.19);
	return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(cell),hash(cell+vec2(1,0)),u.x),
		mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),u.x),u.y) - .5;
}

float rough(vec2 p) {
	mat2 rotate = mat2(vec2(1.7,1.2),vec2(-1.2,1.7));
	float sum = 0.;
	float size = 1.;
	for (int i=0; i<7; i++){
		sum += noise(p) * size;
		p = rotate * p + 17.;
		size *= .52;
	}
	return sum;
}

float island(vec2 p, vec2 centre, vec2 extent) {
	return (length((p-centre)/extent) - 1.) * min(extent.x,extent.y);
}

float shoreline(vec2 p) {
	float d = island(p, vec2(80,18), vec2(367,235));
	d = min(d, island(p, vec2(-52,225), vec2(173,241)));
	d = min(d, island(p, vec2(148,655), vec2(201,256)));
	d = min(d, island(p, vec2(-96,537), vec2(314,158)));
	d = min(d, island(p, vec2(535,859), vec2(306,207)));
	d = min(d, island(p, vec2(1093,849), vec2(280,238)));
	d = min(d, island(p, vec2(1620,656), vec2(291,345)));
	d = min(d, island(p, vec2(1672,341), vec2(193,218)));
	d = min(d, island(p, vec2(1660,87), vec2(319,91)));
	d = min(d, island(p, vec2(1430,-10), vec2(229,137)));
	d = min(d, island(p, vec2(1108,-36), vec2(233,122)));
	d = min(d, island(p, vec2(897,-31), vec2(139,62)));
	d = min(d, island(p, vec2(756,73), vec2(61,25)));
	d = min(d, island(p, vec2(704,102), vec2(37,13)));
	d = min(d, island(p, vec2(285,330), vec2(52,26)));
	d = min(d, island(p, vec2(579,619), vec2(88,34)));
	d = min(d, island(p, vec2(1136,315), vec2(75,28)));
	d = min(d, island(p, vec2(1074,337), vec2(37,16)));
	return d;
}

float rule(float value, float width) {
	return 1. - smoothstep(width, width + max(.52,fwidth(value))*.68, abs(value));
}

float repeat_line(float value, float interval, float width) {
	return rule(mod(value + interval*.5,interval) - interval*.5,width);
}

void fragment(){
	vec2 p = UV*field - origin;
	float fleck = hash(floor(FRAGCOORD.xy)) - .5;
	float broad = noise(p*.011);
	float sharp = rough(p*.01 + 2.14);
	vec2 wander = vec2(noise(p*.016),noise(p*.009 + 8.1));
	float d = shoreline(p + wander * 39.) + 80. * sharp;
	float shoal = island(p,vec2(923,367),vec2(122,44)) + sharp*62.;
	float bank = min(d,shoal + 9.);
	vec3 ink = vec3(.082,.182,.188);
	vec3 sea = vec3(.729,.819,.791);
	vec3 paper = vec3(.901,.851,.708);
	vec3 water = mix(sea, vec3(.508,.702,.695), 1.-smoothstep(55.,57.,bank));
	water = mix(water, vec3(.43,.615,.615), 1.-smoothstep(22.,23.,bank));
	water = mix(water, vec3(.70,.76,.651), 1.-smoothstep(2.,7.,bank));
	water = mix(water, ink, .38*rule(bank-55.,.35)+.38*rule(bank-22.,.20));
	water = mix(water, ink, .11*rule(bank-95.,.20));
	if (shoal < 0.) {
		water = mix(water, vec3(.896,.838,.665), .77);
		water = mix(water, ink, .37*repeat_line(p.y+p.x*.91,8.,.3));
	}
	float hill = d + 23. * sin(p.x*.033 + p.y*.023) + 30. * wander.x;
	vec3 shore = mix(paper, vec3(.772,.658,.434), .5*clamp(-hill/150.,0.,1.));
	shore = mix(shore,vec3(.479,.383,.201), .42*repeat_line(hill,14.,.18)*smoothstep(0.,23.,-d));
	shore = mix(shore, ink, .24*repeat_line(p.x*.57-p.y,5.,.45)*(1.-smoothstep(0.,20.,-d)));
	vec3 color = mix(shore,water,smoothstep(-.5,.4,d));
	color = mix(color,ink,.96*rule(d,.88));
	color = mix(color,ink,.155*max(repeat_line(p.x+44.,202.,.16),repeat_line(p.y+38.,148.,.16)));
	// Blank the name cartouche as a surveyor would before setting type.
	color = mix(color, paper, .86*(1.-smoothstep(.67,1.,length((p-vec2(221,107))/vec2(237,126)))));
	// Leave a wash of blank stock under destination names. Preserve the
	// grain while keeping coastline edges out of the printed letterforms.
	float blank = max(reserve(p,port0),max(reserve(p,port1),reserve(p,port2)));
	color = mix(color,vec3(.829,.871,.811),.94*blank);
	float fold = mod(p.x+10.,405.) - 202.5;
	color *= 1. + (1. - .84*blank)*(-.12*exp(-abs(fold)*.22) + .064*exp(-abs(fold-4.)*.23));
	color += (1. - .55*blank) * (.034*broad + .081*fleck + .035*noise(p*.18));
	COLOR = vec4(color,1.);
}
