# Mietwerk auf dem Mac mini

Der Mac mini rechnet das Spiel. Du und dein Papa öffnet es im Browser, am Handy oder am PC.

## Einmal einrichten

1. Auf dem Mac mini https://nodejs.org öffnen, die Version „LTS“ laden und installieren.
2. Den Ordner `mietwerk-infinity` in deinen Benutzerordner auf dem Mac kopieren. `archiv` kannst du weglassen.
3. Das Programm „Terminal“ öffnen, diese Zeile einfügen und Enter drücken:

   ```
   chmod +x ~/mietwerk-infinity/start.command && ~/mietwerk-infinity/start.command
   ```

4. Fragt der Mac, ob Node Verbindungen annehmen darf: **Erlauben**.
5. Im Fenster steht jetzt unter „Im Heimnetz“ eine Adresse, zum Beispiel `http://192.168.178.40:8123`.

Ab dann reicht ein Doppelklick auf `start.command`. Beenden: das Fenster schließen. Der Stand wird alle paar Sekunden gespeichert.

## Zusammen spielen

1. Beide sind im selben WLAN und öffnen die Adresse.
2. **Zusammen spielen** antippen und den Namen eingeben.
3. **Einer** tippt auf **Neue Runde eröffnen**. Auf dem Bildschirm stehen dann ein Code mit vier Buchstaben, ein QR-Code und ein Link.
4. Alle anderen kommen auf einem dieser Wege in **dieselbe** Runde:
   - den QR-Code mit der Handykamera scannen,
   - die Runde unter „Oder einer Runde beitreten“ antippen,
   - den Code eintippen.
5. Wer die Runde eröffnet hat, wählt Spielart und Länge. Alle melden sich bereit, dann startet die Runde.
6. Wer neu ist, bekommt die Einführung. Die Uhr steht, bis alle fertig sind.

- **Duell** dauert etwa 75 Minuten: aufbauen, kämpfen, Finale. Im Duell das Handy quer halten.
- Bis zu vier Personen passen in eine Runde. Mehrere Runden können gleichzeitig laufen.
- Mit demselben Namen kommst du immer wieder in deine Runde, auch auf einem anderen Gerät.
- Ist einer kurz weg, macht das Spiel Pause. Die anderen können trotzdem weiterspielen.
- Nach dem Ende startet **Revanche** gleich die nächste Runde.
- **Wo finde ich was?** im Menü oben rechts zeigt alle Funktionen und springt direkt hin.
- Wer allein spielt, hat seinen Stand auf jedem Gerät für sich. Der Mac speichert ihn zusätzlich als Datei `stand-….json` im Spielordner. Vergisst der Browser ihn, bietet das Startfenster ihn wieder an.

**Tipp fürs Handy:** Teilen, dann „Zum Home-Bildschirm“. Dann startet das Spiel wie eine App, ohne Adressleiste.

## Von selbst starten

Systemeinstellungen, Allgemein, Anmeldeobjekte: mit dem Plus `start.command` hinzufügen. Dann läuft das Spiel nach jeder Anmeldung am Mac.

Damit sich die Adresse nicht ändert: in der FritzBox beim Mac mini „Immer die gleiche IPv4-Adresse zuweisen“ einschalten.

## Wenn dein Papa nicht im selben WLAN ist

Bitte **keinen** Port in der FritzBox freigeben. Es gibt kein Passwort, jeder könnte mitspielen. Besser: Tailscale (https://tailscale.com) auf dem Mac mini und auf euren Geräten installieren. Dann gilt die Adresse, die Tailscale für den Mac mini anzeigt, mit `:8123` dahinter.

## Es geht nicht?

- **Seite lädt nicht:** Läuft das Fenster auf dem Mac noch? Sind beide im selben WLAN, nicht im Gastnetz?
- **„Port 8123 ist schon belegt“:** Das Spiel läuft schon in einem anderen Fenster.
- **Ohne Internet** startet das Spiel nicht, die 3D-Technik und die Schrift kommen aus dem Netz.
