import prismaMock from '../prisma-mock';
const db = prismaMock as any;
import getTags from '../../app/routes/tag/tag.service';

describe('TagService branch coverage', () => {
  test('returns tags for demo authors without an authenticated id', async () => {
    db.tag.findMany.mockResolvedValue([{ name: 'testing' }] as any);
    await expect(getTags()).resolves.toEqual(['testing']);
    const where = (db.tag.findMany.mock.calls[0][0] as any).where.articles.some.author.OR;
    expect(where).toEqual([{ demo: true }]);
  });

  test('includes authenticated author id when provided', async () => {
    db.tag.findMany.mockResolvedValue([{ name: 'private-tag' }] as any);
    await expect(getTags(9)).resolves.toEqual(['private-tag']);
    const where = (db.tag.findMany.mock.calls[0][0] as any).where.articles.some.author.OR;
    expect(where).toEqual([{ demo: true }, { id: { equals: 9 } }]);
  });
});
