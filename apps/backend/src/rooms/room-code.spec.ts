import {
  generateRoomCode,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from './room-code';

describe('generateRoomCode', () => {
  it('usa solo el alfabeto permitido y la longitud esperada', () => {
    const valid = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
    for (let i = 0; i < 500; i++) expect(generateRoomCode()).toMatch(valid);
  });

  it('no incluye caracteres ambiguos', () => {
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });
});
