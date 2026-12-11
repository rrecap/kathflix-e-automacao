import { Page, Locator } from "@playwright/test";

export class CataloguePage{
    readonly page: Page
    readonly search: Locator
    readonly noMovies: Locator
    readonly catalogSection: Locator

    constructor(page: Page){
        this.page = page
        this.search = page.getByTestId('search-input')
        this.noMovies = page.getByTestId('catalog-empty')
        this.catalogSection = page.getByTestId('section-catalog')
    }

    async buscarFilme(){
        await this.search.fill('Whiplash')
    }

    // só pra o filme com o titulo exato
    filmeCard(titulo: string): Locator{
        return this.catalogSection
                .locator('.card')
                .filter({
                has: this.page.getByText(titulo, { exact: true })
            }).first()
    }

    async acessarFilme(card: Locator){
        await card.getByRole('link').click()
    }
}