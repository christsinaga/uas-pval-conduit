import * as bcrypt from 'bcryptjs';
// Import the Prisma mock before the service so Jest replaces PrismaClient
// before auth.service loads it. This keeps unit tests independent of a real DB.
import prismaMock from '../prisma-mock';
const db = prismaMock as any;
import { createUser, getCurrentUser, login, updateUser } from '../../app/routes/auth/auth.service';

describe('AuthService', () => {
  describe('createUser', () => {
    test('should create new user ', async () => {
      // Given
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

      // When
      // @ts-ignore
      prismaMock.user.create.mockResolvedValue(mockedResponse);

      // Then
      await expect(createUser(user)).resolves.toHaveProperty('token');
    });

    test('should throw an error when creating new user with empty username ', async () => {
      // Given
      const user = {
        id: 123,
        username: ' ',
        email: 'realworld@me',
        password: '1234',
      };

      // Then
      const error = String({ errors: { username: ["can't be blank"] } });
      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an error when creating new user with empty email ', async () => {
      // Given
      const user = {
        id: 123,
        username: 'RealWorld',
        email: '  ',
        password: '1234',
      };

      // Then
      const error = String({ errors: { email: ["can't be blank"] } });
      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an error when creating new user with empty password ', async () => {
      // Given
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: ' ',
      };

      // Then
      const error = String({ errors: { password: ["can't be blank"] } });
      await expect(createUser(user)).rejects.toThrow(error);
    });

    test('should throw an exception when creating a new user with already existing user on same username ', async () => {
      // Given
      const user = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
      };

      const mockedExistingUser = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedExistingUser);

      // Then
      const error = { email: ['has already been taken'] }.toString();
      await expect(createUser(user)).rejects.toThrow(error);
    });
  });

  describe('login', () => {
    test('should return a token', async () => {
      // Given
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

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedResponse);

      // Then
      await expect(login(user)).resolves.toHaveProperty('token');
    });

    test('should throw an error when the email is empty', async () => {
      // Given
      const user = {
        email: ' ',
        password: '1234',
      };

      // Then
      const error = String({ errors: { email: ["can't be blank"] } });
      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error when the password is empty', async () => {
      // Given
      const user = {
        email: 'realworld@me',
        password: ' ',
      };

      // Then
      const error = String({ errors: { password: ["can't be blank"] } });
      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error when no user is found', async () => {
      // Given
      const user = {
        email: 'realworld@me',
        password: '1234',
      };

      // When
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Then
      const error = String({ errors: { 'email or password': ['is invalid'] } });
      await expect(login(user)).rejects.toThrow(error);
    });

    test('should throw an error if the password is wrong', async () => {
      // Given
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

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedResponse);

      // Then
      const error = String({ errors: { 'email or password': ['is invalid'] } });
      await expect(login(user)).rejects.toThrow(error);
    });
  });

  describe('getCurrentUser', () => {
    test('should return a token', async () => {
      // Given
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

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedResponse);

      // Then
      await expect(getCurrentUser(id)).resolves.toHaveProperty('token');
    });
  });

  describe('updateUser', () => {
    test('should reject an email already used by another user', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({ id: 999 } as any);
      await expect(
        updateUser({ email: 'taken@example.com' }, 123),
      ).rejects.toMatchObject({
        errorCode: 422,
        message: { errors: { email: ['has already been taken'] } },
      });
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    test('should allow keeping the current user email', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({ id: 123 } as any);
      prismaMock.user.update.mockResolvedValue({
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
      // Given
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

      // When
      prismaMock.user.update.mockResolvedValue(mockedResponse);

      // Then
      await expect(updateUser(user, user.id)).resolves.toHaveProperty('token');
    });
  });
});

describe('AuthService additional branch coverage', () => {
  test('createUser rejects an existing username when email is available', async () => {
    db.user.findUnique
      .mockResolvedValueOnce(null as any)
      .mockResolvedValueOnce({ id: 22 } as any);
    await expect(createUser({ email: 'new@example.com', username: 'taken', password: 'secret' } as any))
      .rejects.toMatchObject({ errorCode: 422 });
  });

  test('createUser accepts optional image, bio and demo values', async () => {
    db.user.findUnique.mockResolvedValue(null as any);
    db.user.create.mockResolvedValue({
      id: 23, email: 'optional@example.com', username: 'optional', bio: 'Bio', image: 'https://example.com/a.png',
    } as any);
    await expect(createUser({
      email: 'optional@example.com', username: 'optional', password: 'secret',
      bio: 'Bio', image: 'https://example.com/a.png', demo: true,
    } as any)).resolves.toHaveProperty('token');
    expect(db.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ bio: 'Bio', image: 'https://example.com/a.png', demo: true }),
    }));
  });

  test('updateUser rejects a username already used by another user', async () => {
    db.user.findUnique.mockResolvedValueOnce({ id: 99 } as any);
    await expect(updateUser({ username: 'taken' }, 23)).rejects.toMatchObject({ errorCode: 422 });
    expect(db.user.update).not.toHaveBeenCalled();
  });

  test('updateUser updates only supplied profile fields when password is omitted', async () => {
    db.user.findUnique.mockResolvedValueOnce(null as any);
    db.user.update.mockResolvedValue({
      id: 23, email: 'user@example.com', username: 'new-name', bio: null, image: null,
    } as any);
    await expect(updateUser({ username: 'new-name' }, 23)).resolves.toHaveProperty('token');
    const call = db.user.update.mock.calls[0][0] as any;
    expect(call.data).toEqual({ username: 'new-name' });
  });
});
