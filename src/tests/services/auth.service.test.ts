
import * as bcrypt from 'bcryptjs';

// Import Prisma mock before the service
import prismaMock from '../prisma-mock';

const db = prismaMock as any;

import {
  createUser,
  getCurrentUser,
  login,
  updateUser,
} from '../../app/routes/auth/auth.service';

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createUser', () => {
    test('should create new user', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
      };

      const mockedResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      db.user.findUnique
        .mockReset()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      db.user.create.mockReset();
      db.user.create.mockResolvedValue(mockedResponse as any);

      await expect(createUser(user)).resolves.toHaveProperty('token');
    });

    test('should throw an error when creating new user with empty username', async () => {
      const user = {
        id: 123,
        username: ' ',
        email: 'realworld@me',
        password: '1234',
      };

      const error = String({
        errors: { username: ["can't be blank"] },
      });

      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an error when creating new user with empty email', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: '  ',
        password: '1234',
      };

      const error = String({
        errors: { email: ["can't be blank"] },
      });

      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an error when creating new user with empty password', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: ' ',
      };

      const error = String({
        errors: { password: ["can't be blank"] },
      });

      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an exception when creating a new user with already existing email', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
      };

      db.user.findUnique.mockResolvedValueOnce({
        id: 123,
      } as any);

      await expect(createUser(user)).rejects.toMatchObject({
        errorCode: 422,
      });

      expect(db.user.create).not.toHaveBeenCalled();
    });

    test('should throw an exception when creating a new user with already existing username', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
      };

      db.user.findUnique
        .mockResolvedValueOnce(null as any)
        .mockResolvedValueOnce({ id: 456 } as any);

      await expect(createUser(user)).rejects.toMatchObject({
        errorCode: 422,
      });

      expect(db.user.create).not.toHaveBeenCalled();
    });

    test('should reject invalid email format', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'budi',
        password: '1234',
      };

      await expect(createUser(user)).rejects.toMatchObject({
        errorCode: 422,
      });
    });
  });

  describe('login', () => {
    test('should return a token', async () => {
      const user = {
        email: 'realworld@me',
        password: '1234',
      };

      const hashedPassword = await bcrypt.hash(user.password, 10);

      const mockedResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: hashedPassword,
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      db.user.findUnique.mockResolvedValue(mockedResponse as any);

      await expect(login(user)).resolves.toHaveProperty('token');
    });

    test('should throw an error when the email is empty', async () => {
      const user = {
        email: ' ',
        password: '1234',
      };

      const error = String({
        errors: { email: ["can't be blank"] },
      });

      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error when the password is empty', async () => {
      const user = {
        email: 'realworld@me',
        password: ' ',
      };

      const error = String({
        errors: { password: ["can't be blank"] },
      });

      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error when no user is found', async () => {
      const user = {
        email: 'realworld@me',
        password: '1234',
      };

      db.user.findUnique.mockResolvedValue(null as any);

      const error = String({
        errors: { 'email or password': ['is invalid'] },
      });

      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error if the password is wrong', async () => {
      const user = {
        email: 'realworld@me',
        password: '1234',
      };

      const hashedPassword = await bcrypt.hash('4321', 10);

      const mockedResponse = {
        id: 123,
        username: 'Gerome',
        email: 'realworld@me',
        password: hashedPassword,
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      db.user.findUnique.mockResolvedValue(mockedResponse as any);

      const error = String({
        errors: { 'email or password': ['is invalid'] },
      });

      await expect(login(user)).rejects.toThrow(error);
    });
  });

  describe('getCurrentUser', () => {
    test('should return a token', async () => {
      const id = 123;

      const mockedResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      db.user.findUnique.mockResolvedValue(mockedResponse as any);

      await expect(getCurrentUser(id)).resolves.toHaveProperty('token');
    });
  });

  describe('updateUser', () => {
    test('should reject an email already used by another user', async () => {
      db.user.findUnique.mockResolvedValueOnce({
        id: 999,
      } as any);

      await expect(
        updateUser({ email: 'taken@example.com' }, 123),
      ).rejects.toMatchObject({
        errorCode: 422,
        message: {
          errors: {
            email: ['has already been taken'],
          },
        },
      });

      expect(db.user.update).not.toHaveBeenCalled();
    });

    test('should allow keeping the current user email', async () => {
      db.user.findUnique.mockResolvedValueOnce({
        id: 123,
      } as any);

      db.user.update.mockResolvedValue({
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        bio: null,
        image: null,
      } as any);

      await expect(
        updateUser({ email: 'realworld@me' }, 123),
      ).resolves.toHaveProperty('token');
    });

    test('should return a token', async () => {
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
      };

      const mockedResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      db.user.update.mockResolvedValue(mockedResponse as any);

      await expect(updateUser(user, user.id)).resolves.toHaveProperty('token');
    });
  });
});

describe('AuthService additional branch coverage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('createUser rejects an existing username when email is available', async () => {
    db.user.findUnique
      .mockResolvedValueOnce(null as any)
      .mockResolvedValueOnce({ id: 22 } as any);

    await expect(
      createUser({
        email: 'new@example.com',
        username: 'taken',
        password: 'secret',
      } as any),
    ).rejects.toMatchObject({
      errorCode: 422,
    });
  });

  test('createUser accepts optional image, bio and demo values', async () => {
    db.user.findUnique
      .mockResolvedValueOnce(null as any)
      .mockResolvedValueOnce(null as any);

    db.user.create.mockResolvedValue({
      id: 23,
      email: 'optional@example.com',
      username: 'optional',
      bio: 'Bio',
      image: 'https://example.com/a.png',
    } as any);

    await expect(
      createUser({
        email: 'optional@example.com',
        username: 'optional',
        password: 'secret',
        bio: 'Bio',
        image: 'https://example.com/a.png',
        demo: true,
      } as any),
    ).resolves.toHaveProperty('token');

    expect(db.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          bio: 'Bio',
          image: 'https://example.com/a.png',
          demo: true,
        }),
      }),
    );
  });

  test('updateUser rejects a username already used by another user', async () => {
    db.user.findUnique.mockResolvedValueOnce({
      id: 99,
    } as any);

    await expect(
      updateUser({ username: 'taken' }, 23),
    ).rejects.toMatchObject({
      errorCode: 422,
    });

    expect(db.user.update).not.toHaveBeenCalled();
  });

  test('updateUser updates only supplied profile fields when password is omitted', async () => {
    db.user.findUnique.mockResolvedValueOnce(null as any);

    db.user.update.mockResolvedValue({
      id: 23,
      email: 'user@example.com',
      username: 'new-name',
      bio: null,
      image: null,
    } as any);

    await expect(
      updateUser({ username: 'new-name' }, 23),
    ).resolves.toHaveProperty('token');

    const call = db.user.update.mock.calls[0][0] as any;

    expect(call.data).toEqual({
      username: 'new-name',
    });
  });
});


