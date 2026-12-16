module Api
  module V1
    class UsersController < ApplicationController
      include Pagination

      EDITABLE_FIELDS = %i[first_name last_name date_of_birth].freeze
      PUBLIC_FIELDS = [ :id, *EDITABLE_FIELDS ].freeze

      before_action :require_admin, except: :index

      def index
        users, meta = paginate(User.order(:id))

        render json: { data: users.as_json(only: PUBLIC_FIELDS), meta: }
      end

      def create
        user = User.new(user_params)

        if user.save
          render_user user, status: :created
        else
          render_validation_errors user
        end
      end

      def update
        user = User.find(params[:id])

        if user.update(user_params)
          render_user user
        else
          render_validation_errors user
        end
      end

      private

      def user_params
        params.permit(*EDITABLE_FIELDS)
      end

      def render_user(user, status: :ok)
        render json: { data: user.as_json(only: PUBLIC_FIELDS) }, status:
      end
    end
  end
end
