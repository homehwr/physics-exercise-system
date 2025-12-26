import Vue from "vue";
import VueRouter from "vue-router";
import HomeView from "../views/HomeView.vue";

Vue.use(VueRouter);

const routes = [
  {
    path: "/",
    name: "home",
    component: HomeView,
  },
  {
    path: "/about",
    name: "about",
    // route level code-splitting
    // this generates a separate chunk (about.[hash].js) for this route
    // which is lazy-loaded when the route is visited.
    component: () =>
      import(/* webpackChunkName: "about" */ "../views/AboutView.vue"),
  },
  {
    path: "/login",
    name: "login",
    component: () => import(/* webpackChunkName: "login" */ "../views/LoginView.vue"),
  },
  {
    path: '/manage',
    name: 'manage',
    component: () => import(/* webpackChunkName: "manage" */ '../components/manage/bar.vue'),
    // redirect: "/manage/index",
    children: [
      // {
      //   path: "index",
      //   component: () => import(/* webpackChunkName: "manage" */ "../components/manage/index.vue")
      // },
      {
        path: "UserList",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/UserList.vue")
      },
      {
        path: "create-template",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/CreateBlank.vue")
      },
      {
        path: "knowledge-manage",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/knowledge-manage.vue")
      },
      {
        path: "create-blank-normal",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/createQuestion/CreateBlankNormal.vue")
      },
      {
        path: "view-blank-normal",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/viewQuestion/ViewBlankNormal.vue")
      },
      {
        path: "edit-blank-normal",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/viewQuestion/EditBlankNormal.vue")
      },
      {
        path: "create-blank-random",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/createQuestion/CreateBlankRandom.vue")
      },
      {
        path: "view-blank-random",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/viewQuestion/ViewBlankRandom.vue")
      },
      {
        path: "edit-blank-random",
        component: () => import(/* webpackChunkName: "manage" */ "../components/manage/viewQuestion/EditBlankRandom.vue")
      }
    ]
  }
];

const router = new VueRouter({
  mode: "history",
  base: process.env.BASE_URL,
  routes,
});

export default router;
