import {expect, test, TestInfo} from "@playwright/test";
import {LoginPage} from '../pages/login.page'
import {HomePage} from '../pages/home.page'
import { ADMIN, KathflixApi } from "../api_helper/kathflix_api";
import {filme} from '../test_data_admin/filmes'
import { CataloguePage } from "../pages/catalogue.page";

const SENHA_USUARIO_TESTE = 'Senha123'

// cenarios listados aqui precisam de um usuario criado pela API
const CENARIOS_COM_USUARIO = [
    'login com sucesso',
    'acessar perfil',
    'verificar se o catálogo foi preenchido',
    'verificar se o filme foi cadastrado'
]

let loginPage: LoginPage
let homePage: HomePage
let cataloguePage: CataloguePage
const api = new KathflixApi()
let prefixo: string
let createUser: string
let filmeid: number

function precisaDeUsuario(testInfo: TestInfo): boolean{
    return CENARIOS_COM_USUARIO.some((nome) => testInfo.title.includes(nome))
}

test.beforeAll(async() =>{
    await api.loginAdmin()
    const film = await api.criarTitulo(filme)
    filmeid = film.id
})

test.afterAll(async() =>{
    await api.removerTitulo(filmeid)
})

test.beforeEach(async({page}, testInfo) => {
    loginPage = new LoginPage(page)
    homePage = new HomePage(page)
    cataloguePage = new CataloguePage(page)

    if (precisaDeUsuario(testInfo)) {
        prefixo = `autologin-${Date.now()}-${testInfo.workerIndex}`
        createUser = await api.criarUsuario(prefixo, SENHA_USUARIO_TESTE)
    }
    await loginPage.acessarSite()

})

test.afterEach(async ({page}, testInfo) => {
    if (precisaDeUsuario(testInfo)) {
        await api.limparPorPrefixo(prefixo)
    }
})

test("login com sucesso", async({page}) => {
    //act
    await loginPage.login(createUser, SENHA_USUARIO_TESTE)
    
    //assert
    await expect(page).toHaveURL(/home.html/)
    await expect(homePage.username).toHaveText('Usuario automacao')
})

test('login om senha inválida', async({page}) => {
    await loginPage.login(ADMIN.email, 'Senhaerrada')
    await expect(loginPage.error).toHaveText('E-mail ou senha inválidos')
})

test('acessar perfil', async({page}) => {
    await loginPage.login(createUser, SENHA_USUARIO_TESTE)
    await expect(page).toHaveURL(/home.html/)
    await expect(homePage.profile).toBeVisible()
    await homePage.acessarPerfil()
    await expect(page).toHaveURL(/profile.html/)
})

test('verificar se o catálogo foi preenchido', async({page}) => {
    await loginPage.login(createUser, SENHA_USUARIO_TESTE)
    await expect(page).toHaveURL(/home.html/)

    await expect(cataloguePage.noMovies).toBeHidden()
})

test('verificar se o filme foi cadastrado', async({page}) => {
    await loginPage.login(createUser, SENHA_USUARIO_TESTE)
    await expect(page).toHaveURL(/home.html/)

    const whiplash = cataloguePage.filmeCard(filme.title)
    await expect(whiplash).toBeVisible()

    await cataloguePage.acessarFilme(whiplash)
    await expect(page).toHaveURL(/watch.html/)

    // validacoes
    await expect(page.locator('h1')).toHaveText(filme.title)
    await expect(page.getByTestId('watch-meta')).toHaveText(`Filme · ${filme.genre} · ${filme.year}`)

    await page.getByTestId('watch-favorite').click()
    await expect(page.getByText(/Remover dos favoritos/)).toBeVisible()
})