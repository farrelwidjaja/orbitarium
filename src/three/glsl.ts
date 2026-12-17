/*
 * Potongan GLSL bersama.
 * Simplex noise 3D: Ian McEwan, Ashima Arts (webgl-noise), lisensi MIT.
 * https://github.com/ashima/webgl-noise
 */
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float a=0.5; float s=0.0;
  for(int i=0;i<OCT;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; }
  return s;
}
`


/** Kawah: sel 3D acak, tiap sel mungkin berisi satu mangkuk dengan bibir yang menonjol. */
export const CRATERS = /* glsl */ `
vec3 hash33(vec3 p){
  p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));
  return fract(sin(p)*43758.5453123);
}
float craterField(vec3 p, float freq, float density){
  vec3 q=p*freq; vec3 i=floor(q); vec3 f=fract(q);
  float h=0.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 o=hash33(i+g);
    if(o.y>density) continue;
    vec3 c=g+0.15+o*0.7-f;
    float rad=0.18+0.32*o.z;
    float d=length(c)/rad;
    if(d<1.8){
      float bowl=d<1.0?(d*d-1.0)*0.9:0.0;
      float e=(d-1.0)*3.2;
      float rim=exp(-e*e)*0.4;
      h+=bowl+rim;
    }
  }
  return h;
}
`

/** Kepadatan cincin Saturnus menurut jarak relatif t (0 = tepi dalam, 1 = tepi luar). */
export const RING_DENSITY = /* glsl */ `
float ringHash(float n){ return fract(sin(n)*43758.5453); }
float ringNoise(float x){ float i=floor(x); float f=fract(x); return mix(ringHash(i),ringHash(i+1.0),f*f*(3.0-2.0*f)); }
float saturnRingDensity(float t){
  if(t<0.0||t>1.0) return 0.0;
  float c=smoothstep(0.0,0.05,t)*0.28*(t<0.29?1.0:0.0);
  float b=smoothstep(0.27,0.31,t)*(1.0-smoothstep(0.68,0.69,t));
  float a=smoothstep(0.765,0.78,t)*(1.0-smoothstep(0.985,1.0,t));
  float encke=1.0-(smoothstep(0.935,0.94,t)*(1.0-smoothstep(0.946,0.951,t)));
  float d=c+b*0.95+a*0.62*encke;
  d*=0.72+0.28*ringNoise(t*90.0)+0.12*(ringNoise(t*260.0)-0.5);
  return clamp(d,0.0,1.0);
}
`

/** Memutar titik pada sumbu Y; dipakai agar pita awan raksasa gas bergerak dengan laju berbeda per lintang. */
export const FLOW = /* glsl */ `
vec3 flowBands(vec3 p, float speed){
  float a=uTime*speed*(0.6+0.4*sin(p.y*9.0)+0.25*sin(p.y*23.0));
  float c=cos(a); float s=sin(a);
  return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
}
`

/** Fungsi warna permukaan per jenis benda. p = titik pada bola satuan (y = kutub utara). */
export const SURFACES: Record<string, string> = {
  mercury: /* glsl */ `
float height(vec3 p){
  float h=craterField(p,3.2,0.55)*0.9+craterField(p,7.5,0.6)*0.45;
#if OCT>=4
  h+=craterField(p,16.0,0.7)*0.2;
#endif
  return h+0.15*fbm(p*6.0);
}
vec3 surface(vec3 p, out float rough){
  rough=0.95;
  float n=fbm(p*2.6);
  vec3 col=mix(vec3(0.30,0.28,0.26),vec3(0.60,0.56,0.51),0.5+0.5*n);
  col*=0.86+0.18*clamp(hgt,-0.6,0.5);
  return col;
}`,
  moon: /* glsl */ `
float height(vec3 p){
  float h=craterField(p,3.0,0.5)*0.8+craterField(p,8.0,0.6)*0.35;
#if OCT>=4
  h+=craterField(p,18.0,0.65)*0.18;
#endif
  return h;
}
vec3 surface(vec3 p, out float rough){
  rough=0.97;
  float maria=smoothstep(0.05,0.3,fbm(p*1.4+4.0));
  float n=fbm(p*5.0);
  float c=1.0-abs(snoise(p*12.0));
  vec3 col=mix(vec3(0.68,0.67,0.65),vec3(0.36,0.36,0.37),maria);
  col*=0.88+0.1*n+0.08*pow(c,7.0);
  return col;
}`,
  venus: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=0.9;
  vec3 q=p+0.45*vec3(fbm(p*1.6),fbm(p*1.6+5.2),fbm(p*1.6+9.1));
  float b=sin(q.y*9.0+fbm(q*2.5)*2.4);
  vec3 col=mix(vec3(0.78,0.62,0.38),vec3(0.96,0.89,0.72),0.5+0.5*b);
  col=mix(col,vec3(0.99,0.95,0.84),smoothstep(0.2,0.7,fbm(q*3.5))*0.5);
  return col;
}`,
  earth: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  float h=fbm(p*1.7+vec3(2.0,0.0,1.0))+0.18*fbm(p*7.0);
  float land=smoothstep(0.03,0.07,h);
  float lat=abs(p.y);
  vec3 deep=vec3(0.02,0.10,0.28);
  vec3 shallow=vec3(0.06,0.30,0.55);
  vec3 ocean=mix(deep,shallow,smoothstep(-0.25,0.04,h));
  float dry=smoothstep(0.0,0.35,fbm(p*3.0+7.0))*(1.0-smoothstep(0.35,0.6,lat));
  vec3 green=mix(vec3(0.10,0.27,0.09),vec3(0.24,0.36,0.14),fbm(p*9.0)*0.5+0.5);
  vec3 desert=vec3(0.66,0.55,0.34);
  vec3 ground=mix(green,desert,dry);
  ground=mix(ground,vec3(0.36,0.32,0.27),smoothstep(0.25,0.45,h)*0.6);
  vec3 col=mix(ocean,ground,land);
  float ice=smoothstep(0.80,0.86,lat+0.05*snoise(p*6.0));
  col=mix(col,vec3(0.93,0.95,0.98),ice);
  rough=mix(0.42,0.96,max(land,ice));
  return col;
}`,
  clouds: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=1.0;
  return vec3(1.0);
}
float cloudAlpha(vec3 p){
  vec3 q=p+0.3*vec3(fbm(p*2.0+1.0),fbm(p*2.0+4.0),fbm(p*2.0+8.0));
  float c=fbm(q*3.2);
  return smoothstep(0.02,0.42,c)*0.85;
}`,
  mars: /* glsl */ `
float height(vec3 p){
  return craterField(p,4.0,0.35)*0.5+craterField(p,10.0,0.45)*0.2+0.4*fbm(p*2.5);
}
vec3 surface(vec3 p, out float rough){
  rough=0.96;
  float n=fbm(p*2.2);
  float d=smoothstep(0.0,0.35,fbm(p*1.5+3.0));
  vec3 col=mix(vec3(0.74,0.33,0.17),vec3(0.86,0.50,0.30),0.5+0.5*n);
  col=mix(col,vec3(0.38,0.17,0.10),d*0.75);
  float c=1.0-abs(snoise(p*14.0));
  col*=0.92+0.08*pow(c,6.0);
  float cap=smoothstep(0.88,0.93,abs(p.y)+0.03*snoise(p*8.0));
  col=mix(col,vec3(0.95,0.93,0.90),cap);
  return col;
}`,
  jupiter: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  p=flowBands(p,0.05);
  rough=0.85;
  float w=fbm(p*vec3(2.5,7.0,2.5))*0.07;
  float lat=p.y+w;
  float b=sin(lat*26.0)*0.6+sin(lat*57.0+1.3)*0.3+sin(lat*11.0)*0.4;
  vec3 cream=vec3(0.92,0.85,0.73);
  vec3 tan=vec3(0.78,0.62,0.45);
  vec3 brown=vec3(0.52,0.34,0.22);
  vec3 col=mix(cream,tan,smoothstep(-0.4,0.6,b));
  col=mix(col,brown,smoothstep(0.75,1.2,b)*0.8);
  col*=0.94+0.08*fbm(p*vec3(6.0,20.0,6.0));
  // Bintik Merah Besar (sekitar 22° LS).
  float lon=atan(p.z,p.x);
  vec2 e=vec2((lon-0.9)/0.34,(p.y+0.37)/0.115);
  float d=length(e);
  float swirl=fbm(vec3(e*2.0,1.0));
  float spot=1.0-smoothstep(0.65,1.0,d+swirl*0.15);
  col=mix(col,vec3(0.72,0.30,0.18),spot*0.9);
  col=mix(col,vec3(0.86,0.55,0.40),(1.0-smoothstep(0.0,0.45,d))*0.35);
  return col;
}`,
  saturn: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  p=flowBands(p,0.035);
  rough=0.85;
  float lat=p.y+fbm(p*vec3(2.0,6.0,2.0))*0.03;
  float b=sin(lat*20.0)*0.5+sin(lat*47.0)*0.25+sin(lat*7.0)*0.35;
  vec3 col=mix(vec3(0.93,0.86,0.66),vec3(0.80,0.68,0.45),smoothstep(-0.5,0.8,b));
  col=mix(col,vec3(0.66,0.60,0.50),smoothstep(0.86,0.97,abs(p.y))*0.55);
  return col;
}`,
  uranus: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  p=flowBands(p,0.02);
  rough=0.8;
  float b=sin(p.y*16.0+fbm(p*3.0)*0.6)*0.5+0.5;
  vec3 col=mix(vec3(0.60,0.84,0.87),vec3(0.67,0.89,0.91),b*0.5);
  col=mix(col,vec3(0.76,0.93,0.94),smoothstep(0.6,1.0,p.y)*0.4);
  return col;
}`,
  neptune: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  p=flowBands(p,0.03);
  rough=0.8;
  float lat=p.y+fbm(p*vec3(2.0,5.0,2.0))*0.05;
  float b=sin(lat*14.0)*0.5+sin(lat*33.0)*0.25;
  vec3 col=mix(vec3(0.15,0.30,0.75),vec3(0.27,0.47,0.90),0.5+0.5*b);
  col=mix(col,vec3(0.85,0.90,1.0),smoothstep(0.35,0.7,fbm(p*vec3(3.0,12.0,3.0)))*0.25);
  float lon=atan(p.z,p.x);
  float d=length(vec2((lon+1.2)/0.3,(p.y+0.33)/0.11));
  col=mix(col,vec3(0.07,0.13,0.40),(1.0-smoothstep(0.6,1.0,d))*0.8);
  return col;
}`,
  pluto: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=0.95;
  float n=fbm(p*3.0);
  vec3 col=mix(vec3(0.62,0.50,0.40),vec3(0.80,0.68,0.55),0.5+0.5*n);
  float lon=atan(p.z,p.x);
  // Wilayah gelap kemerahan di sekitar khatulistiwa.
  float dark=smoothstep(0.25,0.0,abs(p.y+0.05+0.1*snoise(p*3.0)))*smoothstep(-0.2,0.3,fbm(p*2.0+2.0));
  col=mix(col,vec3(0.30,0.16,0.11),dark*0.85);
  // Dataran es berbentuk hati (Tombaugh Regio).
  vec2 h=vec2(lon-0.2,p.y-0.12);
  float c1=length((h-vec2(-0.16,0.08))*vec2(1.0,1.15));
  float c2=length((h-vec2(0.16,0.08))*vec2(1.0,1.15));
  float tri=max(abs(h.x)*1.1+h.y*0.9,-h.y-0.32);
  float heart=min(min(c1,c2)-0.2,tri-0.08);
  float hm=1.0-smoothstep(-0.02,0.04,heart+0.03*snoise(p*10.0));
  col=mix(col,vec3(0.96,0.92,0.86),hm);
  return col;
}`,
  io: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=0.95;
  float n=fbm(p*3.0);
  vec3 col=mix(vec3(0.90,0.82,0.36),vec3(0.96,0.92,0.62),0.5+0.5*n);
  float s=smoothstep(0.35,0.55,fbm(p*6.0+2.0));
  col=mix(col,vec3(0.60,0.30,0.12),s*0.8);
  return col;
}`,
  europa: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=0.7;
  float l=1.0-abs(snoise(p*5.0));
  float l2=1.0-abs(snoise(p*11.0+5.0));
  vec3 col=vec3(0.86,0.82,0.75);
  col=mix(col,vec3(0.55,0.36,0.24),pow(l,14.0)*0.8+pow(l2,18.0)*0.5);
  return col;
}`,
  ganymede: /* glsl */ `
float height(vec3 p){ return craterField(p,4.0,0.45)*0.5+0.3*fbm(p*vec3(3.0,9.0,3.0)); }
vec3 surface(vec3 p, out float rough){
  rough=0.92;
  float d=smoothstep(-0.1,0.2,fbm(p*2.2));
  return mix(vec3(0.66,0.61,0.55),vec3(0.38,0.33,0.28),d);
}`,
  callisto: /* glsl */ `
float height(vec3 p){ return craterField(p,5.0,0.7)*0.7+craterField(p,12.0,0.7)*0.3; }
vec3 surface(vec3 p, out float rough){
  rough=0.95;
  float s=pow(max(snoise(p*18.0),0.0),5.0);
  return mix(vec3(0.30,0.26,0.22),vec3(0.82,0.78,0.72),s+0.15*fbm(p*4.0));
}`,
  titan: /* glsl */ `
vec3 surface(vec3 p, out float rough){
  rough=0.9;
  float b=sin(p.y*6.0+fbm(p*2.0))*0.5+0.5;
  return mix(vec3(0.78,0.52,0.20),vec3(0.88,0.64,0.30),b*0.6);
}`,
  rocky: /* glsl */ `
float height(vec3 p){ return craterField(p,3.5,0.6)*0.7+craterField(p,9.0,0.6)*0.3+0.2*fbm(p*4.0); }
vec3 surface(vec3 p, out float rough){
  rough=0.97;
  float n=fbm(p*3.5);
  return diffuse*(0.78+0.3*n)*(0.9+0.15*clamp(hgt,-0.6,0.4));
}`,
  icy: /* glsl */ `
float height(vec3 p){ return craterField(p,3.2,0.55)*0.6+craterField(p,8.5,0.55)*0.25; }
vec3 surface(vec3 p, out float rough){
  rough=0.75;
  float n=fbm(p*4.0);
  float streak=pow(1.0-abs(snoise(p*6.0+2.0)),10.0);
  return diffuse*(0.86+0.18*n)+vec3(0.08)*streak;
}`,
  iapetus: /* glsl */ `
float height(vec3 p){ return craterField(p,3.5,0.55)*0.6; }
vec3 surface(vec3 p, out float rough){
  rough=0.9;
  float lon=atan(p.z,p.x);
  float dark=smoothstep(0.25,-0.25,cos(lon)+0.25*fbm(p*3.0))*(1.0-smoothstep(0.55,0.85,abs(p.y)));
  vec3 bright=vec3(0.86,0.84,0.80);
  vec3 coal=vec3(0.16,0.12,0.09);
  float ry=p.y*28.0;
  float ridge=exp(-ry*ry);
  return mix(bright,coal,dark)*(1.0+0.15*ridge);
}`,
  triton: /* glsl */ `
float height(vec3 p){ return 0.25*fbm(p*7.0)+craterField(p,5.0,0.25)*0.25; }
vec3 surface(vec3 p, out float rough){
  rough=0.8;
  float n=fbm(p*5.0);
  vec3 col=mix(vec3(0.78,0.70,0.66),vec3(0.92,0.86,0.82),0.5+0.5*n);
  float cap=smoothstep(-0.1,-0.5,p.y+0.1*snoise(p*6.0));
  col=mix(col,vec3(0.90,0.76,0.70),cap*0.6);
  float spots=smoothstep(0.55,0.75,snoise(p*14.0))*cap;
  return mix(col,vec3(0.35,0.30,0.30),spots*0.7);
}`,
  comet: /* glsl */ `
float height(vec3 p){ return 0.6*fbm(p*3.0)+craterField(p,4.0,0.4)*0.3; }
vec3 surface(vec3 p, out float rough){
  rough=1.0;
  return vec3(0.10,0.09,0.085)*(0.8+0.4*fbm(p*5.0));
}`,
}
