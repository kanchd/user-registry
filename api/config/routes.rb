Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :session, only: :create
      resources :users, only: %i[index create]
      patch "users/:id", to: "users#update", as: :user
    end
  end
end
