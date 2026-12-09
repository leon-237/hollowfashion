// Catalogue de départ. Les prix sont en unités principales (ex. 6.90 = 6,90 £).
// Les champs `art` servent uniquement à générer les illustrations SVG de départ
// (scripts/generate-images.js). Remplacez-les par de vraies photos depuis le back-office.

export const seedProducts = [
  {
    slug: 'kit-resistances-600',
    name: 'Kit de résistances assorties (600 pcs)',
    category: 'Composants passifs',
    price: 6.9,
    stock: 40,
    description:
      'Kit de 600 résistances 1/4 W, de 1 Ω à 1 MΩ, dans 30 valeurs courantes. Idéal pour les prototypes et les réparations. Tolérance 5 %.',
    art: { kind: 'resistors' },
  },
  {
    slug: 'condensateurs-ceramique-100nf',
    name: 'Condensateurs céramique 100 nF (lot de 50)',
    category: 'Composants passifs',
    price: 3.5,
    stock: 120,
    description:
      'Condensateurs de découplage 50 V, boîtier radial 5 mm. Indispensables pour stabiliser l’alimentation de vos circuits.',
    art: { kind: 'capacitors' },
  },
  {
    slug: 'led-5mm-rouge',
    name: 'LED 5 mm rouge (lot de 20)',
    category: 'Optoélectronique',
    price: 2.2,
    stock: 200,
    description:
      'LED 5 mm haute luminosité, tension directe typique 2 V, courant 20 mA. Boîtier diffusant rouge.',
    art: { kind: 'led' },
  },
  {
    slug: 'transistor-2n2222',
    name: 'Transistor NPN 2N2222 (lot de 10)',
    category: 'Semi-conducteurs',
    price: 2.5,
    stock: 150,
    description:
      'Transistor NPN usage général, boîtier TO-92, Vce max 40 V, Ic max 800 mA. Pour la commutation et l’amplification.',
    art: { kind: 'transistors' },
  },
  {
    slug: 'arduino-uno-r3-compatible',
    name: 'Carte compatible Arduino Uno R3',
    category: 'Cartes de développement',
    price: 18.9,
    stock: 25,
    description:
      'Microcontrôleur ATmega328P, 14 entrées/sorties numériques (dont 6 PWM), 6 entrées analogiques. Câble USB inclus. Compatible IDE Arduino.',
    art: { kind: 'board', color: '#1d5fa7', label: 'UNO R3', usb: true },
  },
  {
    slug: 'esp32-devkit-v1',
    name: 'Module ESP32 DevKit V1 (Wi-Fi + Bluetooth)',
    category: 'Cartes de développement',
    price: 9.9,
    stock: 60,
    description:
      'Double cœur 240 MHz, Wi-Fi 2,4 GHz et Bluetooth BLE intégrés, 30 broches. Idéal pour les objets connectés.',
    art: { kind: 'board', color: '#262626', label: 'ESP32', antenna: true },
  },
  {
    slug: 'raspberry-pi-pico',
    name: 'Raspberry Pi Pico (RP2040)',
    category: 'Cartes de développement',
    price: 4.2,
    stock: 80,
    description:
      'Microcontrôleur RP2040 double cœur ARM Cortex-M0+ à 133 MHz, 264 Ko de RAM, 26 GPIO, programmable en MicroPython ou C.',
    art: { kind: 'board', color: '#0e7c4a', label: 'PICO', usb: true },
  },
  {
    slug: 'dht22-temperature-humidite',
    name: 'Capteur température et humidité DHT22',
    category: 'Capteurs',
    price: 5.9,
    stock: 75,
    description:
      'Mesure la température (−40 à 80 °C) et l’humidité (0 à 100 % HR). Sortie numérique, précision ±0,5 °C.',
    art: { kind: 'sensor' },
  },
  {
    slug: 'relais-5v-1-canal',
    name: 'Module relais 5 V, 1 canal',
    category: 'Modules',
    price: 2.9,
    stock: 90,
    description:
      'Relais 10 A / 250 VAC, bobine 5 V, commande compatible logique 3,3 V et 5 V. Pour piloter des appareils secteur.',
    art: { kind: 'relay' },
  },
  {
    slug: 'oled-096-i2c',
    name: 'Écran OLED 0,96" I²C 128×64',
    category: 'Affichage',
    price: 6.5,
    stock: 45,
    description:
      'Écran monochrome 128×64 pixels, interface I²C (adresse 0x3C), alimentation 3,3 V à 5 V.',
    art: { kind: 'screen' },
  },
  {
    slug: 'servo-sg90',
    name: 'Micro servomoteur SG90',
    category: 'Moteurs',
    price: 3.2,
    stock: 100,
    description:
      'Couple 1,8 kg·cm, course 180°, alimentation 4,8 à 6 V. Idéal pour la robotique et les maquettes.',
    art: { kind: 'servo' },
  },
  {
    slug: 'breadboard-830-points',
    name: 'Plaquette de prototypage 830 points',
    category: 'Outillage',
    price: 4.5,
    stock: 70,
    description:
      'Plaquette sans soudure à 830 points avec rails d’alimentation, pas de 2,54 mm. Parfaite pour tester vos montages.',
    art: { kind: 'breadboard' },
  },
  {
    slug: 'hc-05-bluetooth',
    name: 'Module Bluetooth HC-05 (liaison série)',
    category: 'Modules',
    price: 5.2,
    stock: 35,
    description:
      'Module Bluetooth 2.0 maître/esclave, liaison série UART 3,3 V, portée d’environ 10 m.',
    art: { kind: 'board', color: '#2b6cb0', label: 'HC-05', small: true },
  },
  {
    slug: 'alimentation-5v-2a',
    name: 'Alimentation 5 V 2 A (prise jack)',
    category: 'Alimentation',
    price: 7.9,
    stock: 50,
    description:
      'Adaptateur secteur 5 V / 2 A, connecteur jack 5,5 × 2,1 mm, câble de 1,5 m. Compatible Arduino et Raspberry Pi.',
    art: { kind: 'psu' },
  },
  {
    slug: 'hc-sr04-ultrasons',
    name: 'Capteur à ultrasons HC-SR04',
    category: 'Capteurs',
    price: 2.8,
    stock: 110,
    description:
      'Mesure de distance de 2 cm à 4 m, précision de 3 mm, alimentation 5 V, broches Trig et Echo.',
    art: { kind: 'ultrasonic' },
  },
];
