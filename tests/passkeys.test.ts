import { test } from "node:test";
import assert from "node:assert/strict";
import { browserSupportsPasskeys, cleanPasskeyName, MAX_PASSKEY_NAME, passkeyErrorKind, passkeysSwitchedOn } from "../lib/passkeys.ts";

test("passkeys are off unless the switch is set", () => {
  assert.equal(passkeysSwitchedOn(undefined), false);
  assert.equal(passkeysSwitchedOn(""), false);
  assert.equal(passkeysSwitchedOn("0"), false);
  assert.equal(passkeysSwitchedOn("1"), true);
  assert.equal(passkeysSwitchedOn("true"), true);
});

test("passkeys need PublicKeyCredential in the browser", () => {
  assert.equal(browserSupportsPasskeys(undefined), false);
  assert.equal(browserSupportsPasskeys({}), false);
  assert.equal(browserSupportsPasskeys({ PublicKeyCredential: function PublicKeyCredential() {} }), true);
});

test("closing the browser prompt is a quiet cancel", () => {
  const closed = Object.assign(new Error("The operation either timed out or was not allowed."), { name: "NotAllowedError" });
  // supabase-js wraps it: code ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY, cause = the browser error
  assert.equal(passkeyErrorKind({ name: "WebAuthnError", code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: closed }), "cancelled");
  assert.equal(passkeyErrorKind({ name: "WebAuthnError", code: "ERROR_CEREMONY_ABORTED" }), "cancelled");
  assert.equal(passkeyErrorKind(closed), "cancelled");
});

test("other passkey errors are sorted, unknown ones fail", () => {
  assert.equal(passkeyErrorKind({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" }), "exists");
  assert.equal(passkeyErrorKind({ name: "AuthApiError", code: "webauthn_credential_exists" }), "exists");
  assert.equal(passkeyErrorKind({ name: "AuthApiError", code: "too_many_passkeys" }), "tooMany");
  assert.equal(passkeyErrorKind({ name: "AuthApiError", code: "webauthn_verification_failed" }), "failed");
  assert.equal(passkeyErrorKind({ name: "AuthApiError", code: "passkey_disabled" }), "failed");
  assert.equal(passkeyErrorKind(null), "failed");
  assert.equal(passkeyErrorKind("boom"), "failed");
});

test("passkey names are trimmed to what Supabase accepts", () => {
  assert.equal(cleanPasskeyName("  My   iPhone \n"), "My iPhone");
  assert.equal(cleanPasskeyName("x".repeat(200)).length, MAX_PASSKEY_NAME);
});
