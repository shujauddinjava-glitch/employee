//save from server crash    code is render on server (! exist) wind and sessionstorage
export function getSavedEmployeeUser() {
  if (typeof window === "undefined") return null;

//  sessionstorage fetch data from json.parse() convert to js obj .
//  if data is corrupted no app crash catch block use remove and return null
  const savedUser = sessionStorage.getItem("employeeUser");
  if (!savedUser) return null;

  try {
    return JSON.parse(savedUser);
  } catch {
    sessionStorage.removeItem("employeeUser");
    return null;
  }
}

//login (user obj to j str)
export function saveEmployeeUser(user) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem("employeeUser", JSON.stringify(user));
}

//(logout) key delete 
export function clearEmployeeUser() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem("employeeUser");
}

// (!) hyphen and start+91  then  =10
export function isValid10DigitPhone(phone) {
  const cleaned = (phone || "").replace(/[\s-]/g, "").replace(/^\+91/, "");
  return /^\d{10}$/.test(cleaned);
}


// it's a client-side utility module
// uses SSR-safe sessionStorage helpers (get, save, clear empUser)
// to persist authenticated user sessions across refreshes and provides a regex-based isValid10DigitPhone (ind)