#version 100
#define PI 3.14159265358979324
#define M_L 0.3819660113
#define M_R 0.6180339887
#define MAXR 8
#define SOLVER 8
#define FLOOR_Y -1.08
precision highp float;
float kernal(vec3 ver);
uniform vec3 right, forward, up, origin;
varying vec3 dir, localdir;
uniform float len;

bool traceVolume(
   vec3 ro,
   vec3 rd,
   vec3 viewDir,
   float marchLen,
   out float hitR,
   out vec3 hitPos,
   out vec3 hitNorm,
   out vec3 outCol
) {
   vec3 ver;
   int sign = 0;
   float v, v1, v2;
   float r1, r2, r3, r4, m1, m2, m3, m4;
   vec3 n, refl;
   const float step = 0.002;
   outCol = vec3(0.0);
   hitR = 0.0;
   hitPos = ro;
   hitNorm = vec3(0.0, 1.0, 0.0);

   v1 = kernal(ro + rd * (step * marchLen));
   v2 = kernal(ro);
   for (int k = 2; k < 1002; k++) {
      ver = ro + rd * (step * marchLen * float(k));
      v = kernal(ver);
      if (v > 0.0 && v1 < 0.0) {
         r1 = step * marchLen * float(k - 1);
         r2 = step * marchLen * float(k);
         m1 = kernal(ro + rd * r1);
         m2 = kernal(ro + rd * r2);
         for (int l = 0; l < SOLVER; l++) {
            r3 = r1 * 0.5 + r2 * 0.5;
            m3 = kernal(ro + rd * r3);
            if (m3 > 0.0) {
               r2 = r3;
               m2 = m3;
            } else {
               r1 = r3;
               m1 = m3;
            }
         }
         if (r3 < 2.0 * marchLen) {
            sign = 1;
            break;
         }
      }
      if (v < v1 && v1 > v2 && v1 < 0.0 && (v1 * 2.0 > v || v1 * 2.0 > v2)) {
         r1 = step * marchLen * float(k - 2);
         r2 = step * marchLen * (float(k) - 2.0 + 2.0 * M_L);
         r3 = step * marchLen * (float(k) - 2.0 + 2.0 * M_R);
         r4 = step * marchLen * float(k);
         m2 = kernal(ro + rd * r2);
         m3 = kernal(ro + rd * r3);
         for (int l = 0; l < MAXR; l++) {
            if (m2 > m3) {
               r4 = r3;
               r3 = r2;
               r2 = r4 * M_L + r1 * M_R;
               m3 = m2;
               m2 = kernal(ro + rd * r2);
            } else {
               r1 = r2;
               r2 = r3;
               r3 = r4 * M_R + r1 * M_L;
               m2 = m3;
               m3 = kernal(ro + rd * r3);
            }
         }
         if (m2 > 0.0) {
            r1 = step * marchLen * float(k - 2);
            r2 = r2;
            m1 = kernal(ro + rd * r1);
            m2 = kernal(ro + rd * r2);
            for (int l = 0; l < SOLVER; l++) {
               r3 = r1 * 0.5 + r2 * 0.5;
               m3 = kernal(ro + rd * r3);
               if (m3 > 0.0) {
                  r2 = r3;
                  m2 = m3;
               } else {
                  r1 = r3;
                  m1 = m3;
               }
            }
            if (r3 < 2.0 * marchLen && r3 > step * marchLen) {
               sign = 1;
               break;
            }
         } else if (m3 > 0.0) {
            r1 = step * marchLen * float(k - 2);
            r2 = r3;
            m1 = kernal(ro + rd * r1);
            m2 = kernal(ro + rd * r2);
            for (int l = 0; l < SOLVER; l++) {
               r3 = r1 * 0.5 + r2 * 0.5;
               m3 = kernal(ro + rd * r3);
               if (m3 > 0.0) {
                  r2 = r3;
                  m2 = m3;
               } else {
                  r1 = r3;
                  m1 = m3;
               }
            }
            if (r3 < 2.0 * marchLen && r3 > step * marchLen) {
               sign = 1;
               break;
            }
         }
      }
      v2 = v1;
      v1 = v;
   }
   if (sign == 1) {
      ver = ro + rd * r3;
      hitR = r3;
      hitPos = ver;
      r1 = ver.x * ver.x + ver.y * ver.y + ver.z * ver.z;
      n.x = kernal(ver - right * (r3 * 0.00025)) - kernal(ver + right * (r3 * 0.00025));
      n.y = kernal(ver - up * (r3 * 0.00025)) - kernal(ver + up * (r3 * 0.00025));
      n.z = kernal(ver + forward * (r3 * 0.00025)) - kernal(ver - forward * (r3 * 0.00025));
      r3 = max(n.x * n.x + n.y * n.y + n.z * n.z, 1e-12);
      n = n * (1.0 / sqrt(r3));
      hitNorm = n;
      ver = viewDir;
      r3 = max(ver.x * ver.x + ver.y * ver.y + ver.z * ver.z, 1e-12);
      ver = ver * (1.0 / sqrt(r3));
      refl = n * (-2.0 * dot(ver, n)) + ver;
      r3 = refl.x * 0.276 + refl.y * 0.920 + refl.z * 0.276;
      r4 = n.x * 0.276 + n.y * 0.920 + n.z * 0.276;
      r3 = max(0.0, r3);
      r3 = r3 * r3 * r3 * r3;
      r3 = r3 * 0.45 + r4 * 0.25 + 0.3;
      n.x = sin(r1 * 10.0) * 0.5 + 0.5;
      n.y = sin(r1 * 10.0 + 2.05) * 0.5 + 0.5;
      n.z = sin(r1 * 10.0 - 2.05) * 0.5 + 0.5;
      outCol = n * r3;
      return true;
   }
   return false;
}

vec3 mirrorFloorBase(vec3 fp, vec3 rdUnit) {
   float rad = length(fp.xz);
   float fade = exp(-rad * 0.32);
   float gx = abs(fract(fp.x * 2.5 + 0.5) - 0.5);
   float gz = abs(fract(fp.z * 2.5 + 0.5) - 0.5);
   float grid = smoothstep(0.035, 0.0, min(gx, gz));
   float rings = smoothstep(0.04, 0.0, abs(fract(rad * 2.0) - 0.5));
   vec3 base = vec3(0.025, 0.032, 0.045) * (0.4 + 0.6 * fade);
   base += vec3(0.06, 0.14, 0.22) * grid * fade * 0.55;
   base += vec3(0.12, 0.08, 0.24) * rings * fade * 0.45;
   return base;
}

void main() {
   float hitR;
   vec3 hitPos, hitNorm, color;

   // 第 1 遍：主光线始终完整执行 1000 步分形追踪（绝不提前被地面截断）
   bool hitPrimary = traceVolume(origin, dir, localdir, len, hitR, hitPos, hitNorm, color);

   // 检测地面镜子 (y = FLOOR_Y)
   float tFloor = (FLOOR_Y - origin.y) / dir.y;
   bool hitFloor = (dir.y < -0.0001) && (tFloor > 0.0) && (tFloor < 4.5 * len) && (!hitPrimary || tFloor < hitR);

   if (hitFloor) {
      vec3 fp = origin + dir * tFloor;
      vec3 rdUnit = normalize(dir);
      float rad = length(fp.xz);
      // 镜面微涟漪法线
      float wave = cos(rad * 18.0) * 0.010 * exp(-rad * 0.35);
      vec2 radial = fp.xz / max(rad, 0.001);
      vec3 floorN = normalize(vec3(radial.x * wave, 1.0, radial.y * wave));

      vec3 reflDir1 = reflect(rdUnit, floorN);
      vec3 reflDir2 = normalize(reflDir1 + vec3(0.014, 0.008, -0.014));
      float reflLen = max(len * 1.45, length(fp) * 1.15);

      float rHit1, rHit2;
      vec3 rPos1, rNorm1, rCol1;
      vec3 rPos2, rNorm2, rCol2;

      // 第 2 遍 & 第 3 遍：从镜面发射两条 1000 步反射光线（主镜面反射 + 柔光微散射反射）
      bool h1 = traceVolume(fp + floorN * 0.004, reflDir1, reflDir1, reflLen, rHit1, rPos1, rNorm1, rCol1);
      bool h2 = traceVolume(fp + floorN * 0.004, reflDir2, reflDir2, reflLen, rHit2, rPos2, rNorm2, rCol2);

      vec3 floorBase = mirrorFloorBase(fp, rdUnit);
      vec3 reflCol = floorBase;
      if (h1 && h2) {
         reflCol = rCol1 * 0.72 + rCol2 * 0.28;
      } else if (h1) {
         reflCol = mix(floorBase, rCol1, 0.85);
      } else if (h2) {
         reflCol = mix(floorBase, rCol2, 0.65);
      }

      float fresnel = 0.58 + 0.40 * pow(1.0 - max(0.0, -rdUnit.y), 3.0);
      float distAtten = exp(-rad * 0.14);
      // 蘑菇底部接触阴影与辉光
      float underGlow = exp(-rad * rad * 1.35) * 0.12;
      color = mix(floorBase, reflCol * distAtten, fresnel) + vec3(0.08, 0.05, 0.16) * underGlow;
   } else if (hitPrimary) {
      // 命中 3D 模型表面时，也追加一遍 1000 步二次镜面反射追踪（自反射 + 地面镜反射）
      vec3 rdUnit = normalize(dir);
      vec3 surfRefl = reflect(rdUnit, hitNorm);
      float sHit;
      vec3 sPos, sNorm, sCol;
      bool hSurf = traceVolume(hitPos + hitNorm * (len * 0.005), surfRefl, surfRefl, len, sHit, sPos, sNorm, sCol);
      float fres = pow(1.0 - max(0.0, dot(-rdUnit, hitNorm)), 3.0);
      if (hSurf) {
         color = mix(color, sCol, 0.28 + 0.32 * fres);
      } else if (surfRefl.y < -0.001) {
         float tf = (FLOOR_Y - hitPos.y) / surfRefl.y;
         if (tf > 0.0 && tf < 3.5 * len) {
            vec3 fp2 = hitPos + surfRefl * tf;
            color = mix(color, mirrorFloorBase(fp2, surfRefl) * 1.6, 0.22 * fres);
         }
      }
   }

   gl_FragColor = vec4(color.x, color.y, color.z, 1.0);
}
float kernal(vec3 ver){
   vec3 a;
   float b,c,d,e;
   a=ver;
   for(int i=0;i<5;i++){
       b=length(a);
       c=atan(a.y,a.x)*8.0;
       e=1.0/b;
       d=acos(a.z/b)*8.0;
       b=pow(b,8.0);
       a=vec3(b*sin(d)*cos(c),b*sin(d)*sin(c),b*cos(d))+ver;
       if(b>6.0){
           break;
       }
   }
   return 4.0-a.x*a.x-a.y*a.y-a.z*a.z;
}
