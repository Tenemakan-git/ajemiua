import { getApiUrl } from "@/configs/config"

class MembersService {
    private base_url = getApiUrl("/users")
    

    async getAll() {
        const endpoint = `${this.base_url}`
        const response = await fetch(endpoint, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
        })

        if (!response.ok) {
            throw new Error('Erreur lors de la récupération des membres')
        }

        const data = await response.json()
        return Array.isArray(data) ? data : data.results || []
    }
    
}

export default new MembersService