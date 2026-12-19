// ESP32 -> Khutrukey backend -> PostgreSQL
// Sends ONE dummy transaction at boot. Press the ESP32 reset (EN) button to send another.
// No LCD, buttons or IR sensor needed.

#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

// IP address of the computer running the backend (NOT localhost).
// On Windows run `ipconfig` and use the IPv4 Address, e.g. 192.168.1.10
const char* API_URL = "http://192.168.1.10:5050/api/transactions";

bool connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting to Wi-Fi");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());
    return true;
  }
  Serial.println("Wi-Fi failed (check name/password, and use a 2.4 GHz network)");
  return false;
}

void sendDummyTransaction() {
  // Same fields the transactions table uses: payment_method, total, note
  String body = "{\"payment_method\":\"cash\",\"total\":1250,\"note\":\"esp32 dummy test\"}";

  HTTPClient http;
  http.begin(API_URL);
  http.setTimeout(5000);
  http.addHeader("Content-Type", "application/json");

  int code = http.POST(body);

  Serial.print("POST ");
  Serial.println(body);
  Serial.print("HTTP status: ");
  Serial.println(code);              // 201 = saved in the database
  if (code > 0) Serial.println(http.getString());
  else Serial.println(HTTPClient::errorToString(code));

  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(500);
  if (connectWifi()) sendDummyTransaction();
}

void loop() {}
