/**
 * Socios ficticios para el ambiente preview. Los RUT son válidos (pasan la
 * verificación del dígito) pero no pertenecen a nadie del club. Hay varios con
 * la misma membresía porque cada login cierra la sesión anterior de ese RUT.
 */
export const DEMO_MEMBERS = [
  {
    rut: "99999901-8",
    firstName: "Camila",
    lastName: "Demo Privilege",
    clubWilierNumber: "9001",
    membershipName: "Wilier Privilege Club",
  },
  {
    rut: "99999902-6",
    firstName: "Tomás",
    lastName: "Demo Privilege",
    clubWilierNumber: "9002",
    membershipName: "Wilier Privilege Club",
  },
  {
    rut: "99999903-4",
    firstName: "Valentina",
    lastName: "Demo Black",
    clubWilierNumber: "9003",
    membershipName: "Team Black",
  },
  {
    rut: "99999904-2",
    firstName: "Ignacio",
    lastName: "Demo Sin Club",
    clubWilierNumber: null,
    membershipName: null,
  },
  {
    rut: "99999905-0",
    firstName: "Martina",
    lastName: "Demo Cycling",
    clubWilierNumber: "9005",
    membershipName: "Cycling Adventure",
  },
];

export const DEMO_NOTIFICATIONS = [
  "Bienvenidos al club All4Bikers",
  "Este sábado salimos a las 8:00 desde la tienda",
  "Nueva colección de jerseys disponible para socios",
];
