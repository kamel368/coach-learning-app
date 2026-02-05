import { supabase } from '../../lib/supabase'

/**
 * Créer une nouvelle catégorie
 * @param {Object} categoryData - Données de la catégorie {name, organization_id, description}
 * @returns {Promise<{data: Object, error: any}>}
 */
export const createCategory = async (categoryData) => {
  try {
    console.log('[Supabase Categories] 📝 Creating category:', categoryData)
    
    if (!categoryData.organization_id) {
      throw new Error('organization_id is required')
    }
    
    if (!categoryData.name?.trim()) {
      throw new Error('Category name is required')
    }
    
    const { data, error } = await supabase
      .from('categories')
      .insert([{
        name: categoryData.name.trim(),
        organization_id: categoryData.organization_id,
        description: categoryData.description || '',
        created_at: new Date().toISOString()
      }])
      .select()
      .single()

    if (error) {
      console.error('[Supabase Categories] ❌ Error:', error)
      return { data: null, error }
    }

    console.log('[Supabase Categories] ✅ Category created:', data)
    return { data, error: null }
  } catch (error) {
    console.error('[Supabase Categories] ❌ Exception:', error)
    return { data: null, error }
  }
}

/**
 * Récupérer toutes les catégories d'une organisation
 * @param {string} organizationId - ID de l'organisation
 * @returns {Promise<{data: Array, error: any}>}
 */
export const getCategories = async (organizationId) => {
  try {
    console.log('[Supabase Categories] 📂 Fetching categories for org:', organizationId)
    
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('organization_id', organizationId)
      .order('name', { ascending: true })

    if (error) {
      console.error('[Supabase Categories] ❌ Error:', error)
      return { data: null, error }
    }

    console.log('[Supabase Categories] ✅ Fetched', data.length, 'categories')
    return { data, error: null }
  } catch (error) {
    console.error('[Supabase Categories] ❌ Exception:', error)
    return { data: null, error }
  }
}

/**
 * Supprimer une catégorie
 * @param {string} categoryId - ID de la catégorie à supprimer
 * @returns {Promise<{data: boolean, error: any}>}
 */
export const deleteCategory = async (categoryId) => {
  try {
    console.log('[Supabase Categories] 🗑️ Deleting category:', categoryId)
    
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', categoryId)

    if (error) {
      console.error('[Supabase Categories] ❌ Error:', error)
      return { data: false, error }
    }

    console.log('[Supabase Categories] ✅ Category deleted')
    return { data: true, error: null }
  } catch (error) {
    console.error('[Supabase Categories] ❌ Exception:', error)
    return { data: false, error }
  }
}
