//reusable helper    function (POST) for api calls (fetch, headers,error handling). no reapeat
//n/w req   BE ==> url (endpoints) post req -> fetch API (build-in)
//head-- data is in j format
// js obj to j str (n/w no raw obj)

// BE res    j str to js obj

// res.ok => status is 2xx => true  //fetch show errror not only n/w fail (4xx, 5xx status) => false 
//  (BE n/w error show) => use throw    data.error

// everything ok BE res.ok=true return

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

//FE call API's

//OTP trigger
export function sendOtp({ email, name }) {
  return postJson("/api/auth/send-otp", { email, name });
}

//verify
export function verifyOtp({ email, otp, issueResetToken }) {
  return postJson("/api/auth/verify-otp", { email, otp, issueResetToken });
}

export function resetPassword({ token, password }) {
  return postJson("/api/auth/reset-password", { token, password });
}

//authentication
export function loginUser({ email, password }) {
  return postJson("/api/auth/login", { email, password });
}

//new user ka poora reg obj (PL) send
export function signupUser(payload) {
  return postJson("/api/auth/signup", payload);
}




// centralized API service layer 
// uses a reusable postJson fetch helper
// handle all authentication requests (l,s,sOTP,vOTP)
// with consistent JSON formatting and error handling.