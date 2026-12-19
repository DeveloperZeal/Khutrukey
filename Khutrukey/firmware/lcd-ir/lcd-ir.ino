#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const int irPin = 34;
LiquidCrystal_I2C lcd(0x27, 16, 2);   // use your scanned address

int lastState = -1;

void setup() {
  Serial.begin(115200);
  pinMode(irPin, INPUT);

  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();

  lcd.setCursor(0, 0);
  lcd.print("IR Sensor Test");
}

void loop() {
  int state = digitalRead(irPin);

  if (state != lastState) {      // update only when the state changes
    lastState = state;

    lcd.setCursor(0, 1);
    if (state == LOW) {
      lcd.print("Object detected ");
    } else {
      lcd.print("No object       ");
    }
  }
  delay(100);
}