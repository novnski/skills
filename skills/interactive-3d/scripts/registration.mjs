// The host exports the matrix actually used to draw the frame, column-major.
// World positions must already include object, bone or instance transforms.
function validPoint(v, count) {
  return v?.length === count && Array.from(v).every(Number.isFinite);
}
function validBox(box) {
  return box && [box.left,box.top,box.width,box.height].every(Number.isFinite) && box.width>0 && box.height>0;
}
function inBox([x,y], box) {
  return x >= box.left && y >= box.top && x < box.left + box.width && y < box.top + box.height;
}

export function projectToViewport(matrix, point, box, depth = "minus-one-to-one") {
  if (!validPoint(matrix,16) || !validPoint(point,3) || !validBox(box) ||
      !["minus-one-to-one","zero-to-one"].includes(depth)) throw TypeError("Invalid projection data");
  const [x,y,z,w] = [0,1,2,3].map(i=>matrix[i]*point[0]+matrix[i+4]*point[1]+matrix[i+8]*point[2]+matrix[i+12]);
  if (![x,y,z,w].every(Number.isFinite) || w <= 0 || Math.abs(x)>w || Math.abs(y)>w ||
      z > w || z < (depth==="zero-to-one" ? 0 : -w)) return null;
  return [box.left+(x/w+1)*box.width/2, box.top+(1-y/w)*box.height/2];
}

export function reviewRegistration({samples, idle}) {
  if (!Array.isArray(samples) || !samples.length) throw Error("Record at least one probe");
  const rows = [];
  for (const sample of samples) {
    const {id, viewport, expectedHit, hit, point, actual, tolerance, matrix, depth} = sample;
    const issues = [], unknown = [];
    let projected = null, error = null;
    const hitId = v=>v===null || (typeof v==="string" && v.trim().length>0);
    if (!id || !validBox(viewport) || !validPoint(actual,2)) unknown.push("Missing input geometry");
    else {
      if (!inBox(actual,viewport)) issues.push("Probe outside content rectangle");
      if (!hitId(expectedHit) || !hitId(hit)) unknown.push("Record expected and observed hits, including explicit null");
      else if (expectedHit!==hit) issues.push("Unexpected hit");
      if (point!==undefined) {
        if (!Number.isFinite(tolerance) || tolerance<0 || !validPoint(matrix,16) || !validPoint(point,3)) {
          unknown.push("Missing projection or tolerance");
        } else {
          projected=projectToViewport(matrix,point,viewport,depth);
          if (!projected || !inBox(projected,viewport)) issues.push("Landmark clipped");
          else {
            error=Math.hypot(actual[0]-projected[0],actual[1]-projected[1]);
            if (error>tolerance) issues.push("Landmark and tested location diverge");
          }
        }
      } else if (expectedHit!==null) unknown.push("Missing world landmark");
    }
    rows.push({id,projected,error,issues,unknown,status:issues.length?"FAIL":unknown.length?"UNVERIFIED":"PASS"});
  }
  if (idle!==undefined) {
    const { settledMs, observedUntilMs, graceMs, drawsMs }=idle;
    const complete=[settledMs,observedUntilMs,graceMs].every(n=>Number.isFinite(n)&&n>=0) &&
      observedUntilMs>settledMs+graceMs && Array.isArray(drawsMs) &&
      drawsMs.every(t=>Number.isFinite(t) && t>=0 && t<=observedUntilMs);
    const late=complete?drawsMs.filter(t=>t>settledMs+graceMs):[];
    rows.push({id:"idle",status:!complete?"UNVERIFIED":late.length?"FAIL":"PASS",late});
  }
  return rows;
}
