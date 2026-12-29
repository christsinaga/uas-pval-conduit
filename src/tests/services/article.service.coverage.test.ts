import prismaMock from '../prisma-mock';
const db = prismaMock as any;
import {
  getArticles,
  getFeed,
  createArticle,
  getArticle,
  updateArticle,
  deleteArticle,
  getCommentsByArticle,
  addComment,
  deleteComment,
  favoriteArticle,
  unfavoriteArticle,
} from '../../app/routes/article/article.service';

const articleRow = (overrides: any = {}) => ({
  id: 10,
  slug: 'sample-1',
  title: 'Sample',
  description: 'Description',
  body: 'Body',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  authorId: 1,
  tagList: [{ name: 'testing' }],
  favoritedBy: [],
  author: { username: 'author', bio: null, image: null, followedBy: [] },
  _count: { favoritedBy: 0 },
  ...overrides,
});

describe('ArticleService branch coverage', () => {
  test('getArticles handles empty filters and default pagination', async () => {
    db.article.count.mockResolvedValue(1 as any);
    db.article.findMany.mockResolvedValue([articleRow()] as any);
    const result = await getArticles({});
    expect(result.articlesCount).toBe(1);
    expect(result.articles[0].slug).toBe('sample-1');
    expect(db.article.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 10 }));
  });

  test('getArticles handles author, tag, favorited and authenticated id filters', async () => {
    db.article.count.mockResolvedValue(0 as any);
    db.article.findMany.mockResolvedValue([] as any);
    await getArticles({ author: 'author', tag: 'testing', favorited: 'reader', offset: '2', limit: '3' }, 7);
    const where = (db.article.findMany.mock.calls[0][0] as any).where.AND;
    expect(where).toHaveLength(3);
    expect(db.article.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 2, take: 3 }));
  });

  test('getFeed returns mapped articles', async () => {
    db.article.count.mockResolvedValue(1 as any);
    db.article.findMany.mockResolvedValue([articleRow({ favoritedBy: [{ id: 7 }] })] as any);
    const result = await getFeed(0, 0, 7);
    expect(result.articles[0].favorited).toBe(true);
    expect(db.article.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 10 }));
  });

  test('createArticle connects tags and maps created article', async () => {
    db.article.findUnique.mockResolvedValue(null);
    db.article.create.mockResolvedValue(articleRow() as any);
    const result = await createArticle({ title: 'Sample', description: 'Description', body: 'Body', tagList: ['testing'] }, 1);
    expect(result.tagList).toEqual(['testing']);
    expect(db.article.create).toHaveBeenCalled();
  });

  test('getArticle returns an existing article', async () => {
    db.article.findUnique.mockResolvedValue(articleRow() as any);
    await expect(getArticle('sample-1', 1)).resolves.toHaveProperty('slug', 'sample-1');
  });

  test('updateArticle updates title, slug, body, description and tags', async () => {
    db.article.findFirst
      .mockResolvedValueOnce({ author: { id: 1, username: 'author' } } as any)
      .mockResolvedValueOnce(null as any);
    db.article.update
      .mockResolvedValueOnce({} as any) // disconnect old tags
      .mockResolvedValueOnce(articleRow({ slug: 'renamed-1', title: 'Renamed' }) as any);
    const result = await updateArticle({ title: 'Renamed', body: 'New body', description: 'New description', tagList: ['new'] }, 'sample-1', 1);
    expect(result.slug).toBe('renamed-1');
    expect(db.article.update).toHaveBeenCalledTimes(2);
  });

  test('updateArticle keeps slug when title is unchanged and tag list is empty', async () => {
    db.article.findFirst.mockResolvedValue({ author: { id: 1, username: 'author' } } as any);
    db.article.update
      .mockResolvedValueOnce({} as any)
      .mockResolvedValueOnce(articleRow() as any);
    const result = await updateArticle({ tagList: [] }, 'sample-1', 1);
    expect(result.slug).toBe('sample-1');
  });

  test('deleteArticle deletes an article owned by the caller', async () => {
    db.article.findFirst.mockResolvedValue({ author: { id: 1, username: 'author' } } as any);
    db.article.delete.mockResolvedValue({} as any);
    await expect(deleteArticle('sample-1', 1)).resolves.toBeUndefined();
    expect(db.article.delete).toHaveBeenCalledWith({ where: { slug: 'sample-1' } });
  });

  test('getCommentsByArticle handles missing article and empty result', async () => {
    db.article.findUnique.mockResolvedValue(null as any);
    await expect(getCommentsByArticle('missing')).resolves.toBeUndefined();
  });

  test('getCommentsByArticle maps comments and following state', async () => {
    db.article.findUnique.mockResolvedValue({ comments: [{
      id: 2, createdAt: new Date(), updatedAt: new Date(), body: 'Nice',
      author: { username: 'commenter', bio: null, image: null, followedBy: [{ id: 5 }] },
    }] } as any);
    const result = await getCommentsByArticle('sample-1', 5);
    expect(result?.[0].author.following).toBe(true);
  });

  test('addComment creates and maps a comment', async () => {
    db.article.findUnique.mockResolvedValue({ id: 10 } as any);
    db.comment.create.mockResolvedValue({
      id: 2, createdAt: new Date(), updatedAt: new Date(), body: 'Nice',
      author: { username: 'commenter', bio: null, image: null, followedBy: [] },
    } as any);
    await expect(addComment('Nice', 'sample-1', 5)).resolves.toHaveProperty('author.following', false);
  });

  test('deleteComment deletes a comment owned by the caller', async () => {
    db.comment.findFirst.mockResolvedValue({ author: { id: 5, username: 'owner' } } as any);
    db.comment.delete.mockResolvedValue({} as any);
    await expect(deleteComment(2, 5)).resolves.toBeUndefined();
    expect(db.comment.delete).toHaveBeenCalledWith({ where: { id: 2 } });
  });

  test('favoriteArticle and unfavoriteArticle map favorite count and state', async () => {
    const row = articleRow({ favoritedBy: [{ id: 5 }], _count: { favoritedBy: 1 } });
    db.article.update.mockResolvedValue(row as any);
    await expect(favoriteArticle('sample-1', 5)).resolves.toHaveProperty('favorited', true);
    await expect(unfavoriteArticle('sample-1', 5)).resolves.toHaveProperty('favoritesCount', 1);
  });
});
