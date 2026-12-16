module Api
  module V1
    class UsersController < ApplicationController
      include Pagination

      USER_FIELDS = %i[id first_name last_name date_of_birth].freeze

      def index
        users, meta = paginate(User.order(:id))

        render json: { data: users.as_json(only: USER_FIELDS), meta: }
      end
    end
  end
end
