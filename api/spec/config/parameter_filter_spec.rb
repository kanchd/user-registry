require "rails_helper"

RSpec.describe "Log filtering" do
  it "hides every personal field on a user" do
    personal_fields = User.column_names - %w[id created_at updated_at]
    filter = ActiveSupport::ParameterFilter.new(Rails.application.config.filter_parameters)

    expect(filter.filter(personal_fields.index_with("secret")).values).to all(eq("[FILTERED]"))
  end
end
