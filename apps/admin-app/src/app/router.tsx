import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminLayout } from './components/layout/admin-layout';
import { ProtectedRoute } from './components/protected-route/protected-route';
import { LoginPage } from './pages/login/login.page';

const PostsListPage = lazy(() => import('./pages/posts/index').then((m) => ({ default: m.Page })));
const PostEditorPage = lazy(() =>
  import('./pages/posts/post-editor.page').then((m) => ({ default: m.PostEditorPage })),
);
const PagesListPage = lazy(() =>
  import('./pages/pages-admin/pages-list.page').then((m) => ({ default: m.PagesListPage })),
);
const PageEditorPage = lazy(() =>
  import('./pages/pages-admin/page-editor.page').then((m) => ({ default: m.PageEditorPage })),
);
const CategoriesPage = lazy(() => import('./pages/categories/index').then((m) => ({ default: m.Page })));
const TagsPage = lazy(() => import('./pages/tags/index').then((m) => ({ default: m.Page })));
const MediaPage = lazy(() => import('./pages/media/index').then((m) => ({ default: m.Page })));
const UsersListPage = lazy(() =>
  import('./pages/users/users-list.page').then((m) => ({ default: m.UsersListPage })),
);
const UserFormPage = lazy(() =>
  import('./pages/users/user-form.page').then((m) => ({ default: m.UserFormPage })),
);

function Loading() {
  return <div className="flex h-full items-center justify-center text-muted-foreground">Loading…</div>;
}

export const router: ReturnType<typeof createBrowserRouter> = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<Loading />}>
            <PostsListPage />
          </Suspense>
        ),
      },
      {
        path: 'posts',
        element: (
          <Suspense fallback={<Loading />}>
            <PostsListPage />
          </Suspense>
        ),
      },
      {
        path: 'posts/new',
        element: (
          <Suspense fallback={<Loading />}>
            <PostEditorPage />
          </Suspense>
        ),
      },
      {
        path: 'posts/:id/edit',
        element: (
          <Suspense fallback={<Loading />}>
            <PostEditorPage />
          </Suspense>
        ),
      },
      {
        path: 'pages',
        element: (
          <Suspense fallback={<Loading />}>
            <PagesListPage />
          </Suspense>
        ),
      },
      {
        path: 'pages/new',
        element: (
          <Suspense fallback={<Loading />}>
            <PageEditorPage />
          </Suspense>
        ),
      },
      {
        path: 'pages/:id/edit',
        element: (
          <Suspense fallback={<Loading />}>
            <PageEditorPage />
          </Suspense>
        ),
      },
      {
        path: 'categories',
        element: (
          <Suspense fallback={<Loading />}>
            <CategoriesPage />
          </Suspense>
        ),
      },
      {
        path: 'tags',
        element: (
          <Suspense fallback={<Loading />}>
            <TagsPage />
          </Suspense>
        ),
      },
      {
        path: 'media',
        element: (
          <Suspense fallback={<Loading />}>
            <MediaPage />
          </Suspense>
        ),
      },
      {
        path: 'users',
        element: (
          <ProtectedRoute minRole="admin">
            <Suspense fallback={<Loading />}>
              <UsersListPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'users/new',
        element: (
          <ProtectedRoute minRole="admin">
            <Suspense fallback={<Loading />}>
              <UserFormPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'users/:id/edit',
        element: (
          <ProtectedRoute minRole="admin">
            <Suspense fallback={<Loading />}>
              <UserFormPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
    ],
  },
]);
